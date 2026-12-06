package lk.techcore.pos.service;

import lk.techcore.pos.config.UserPrincipal;
import lk.techcore.pos.dto.Dtos.*;
import lk.techcore.pos.entity.*;
import lk.techcore.pos.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class BillingService {

    private final BillRepository billRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final UserRepository userRepository;
    private final SoldSerialRepository soldSerialRepository;
    private final DiscountRequestRepository discountRequestRepository;
    private final EmailAlertService emailAlertService;
    private final DtoMapper mapper;

    public BillingService(
            BillRepository billRepository,
            ProductRepository productRepository,
            CustomerRepository customerRepository,
            UserRepository userRepository,
            SoldSerialRepository soldSerialRepository,
            DiscountRequestRepository discountRequestRepository,
            EmailAlertService emailAlertService,
            DtoMapper mapper
    ) {
        this.billRepository = billRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.userRepository = userRepository;
        this.soldSerialRepository = soldSerialRepository;
        this.discountRequestRepository = discountRequestRepository;
        this.emailAlertService = emailAlertService;
        this.mapper = mapper;
    }

    @Transactional
    public BillDto completeSale(CreateBillRequest req, UserPrincipal principal) {
        User cashier = userRepository.findById(principal.getId())
                .orElseThrow(() -> new IllegalArgumentException("Cashier account not found"));

        Customer customer = null;
        if (req.customerId() != null) {
            customer = customerRepository.findById(req.customerId())
                    .orElseThrow(() -> new IllegalArgumentException("Selected customer not found"));
        }

        int nextNo = billRepository.findMaxBillNumber() + 1;
        LocalDate today = LocalDate.now();

        Bill bill = new Bill();
        bill.setBillNumber(nextNo);
        bill.setInvoiceNumber(String.format("INV-%d-%05d", today.getYear(), nextNo));
        bill.setCounterNo(req.counterNo() != null ? req.counterNo() : 1);
        bill.setCustomer(customer);
        bill.setCashier(cashier);
        bill.setPaymentMethod(req.paymentMethod().toUpperCase());
        bill.setBillDate(today);
        bill.setCreatedAt(LocalDateTime.now());

        BigDecimal subtotal = BigDecimal.ZERO;
        List<Product> lowStockAlerts = new ArrayList<>();
        Set<String> seenSerialsInBill = new HashSet<>();

        for (BillItemRequest lineReq : req.items()) {
            Product product = productRepository.findById(lineReq.productId())
                    .orElseThrow(() -> new IllegalArgumentException("Product not found: " + lineReq.productId()));

            if (!"APPROVED".equals(product.getStatus())) {
                throw new IllegalStateException(product.getShortName() + " is pending admin approval and cannot be sold.");
            }
            if (product.getStock() < lineReq.qty()) {
                throw new IllegalStateException("Insufficient stock for " + product.getShortName() + " (only " + product.getStock() + " available).");
            }

            List<String> serials = lineReq.serials() == null ? List.of() : lineReq.serials().stream()
                    .map(s -> s == null ? "" : s.trim().toUpperCase())
                    .filter(s -> !s.isEmpty())
                    .toList();

            if (product.isSerialTracked() && serials.size() != lineReq.qty()) {
                throw new IllegalArgumentException("Exactly " + lineReq.qty() + " serial number(s) required for " + product.getShortName());
            }

            for (String sn : serials) {
                if (!seenSerialsInBill.add(sn)) {
                    throw new IllegalArgumentException("Duplicate serial number in cart: " + sn);
                }
                if (soldSerialRepository.existsBySerialNumberIgnoreCase(sn)) {
                    throw new IllegalStateException("Serial number already sold in a previous bill: " + sn);
                }
            }

            boolean wasLow = product.isLowStock();
            product.setStock(product.getStock() - lineReq.qty());
            productRepository.save(product);
            if (!wasLow && product.isLowStock()) {
                lowStockAlerts.add(product);
            }

            BillItem billItem = new BillItem();
            billItem.setBill(bill);
            billItem.setProduct(product);
            billItem.setSkuSnapshot(product.getSku());
            billItem.setNameSnapshot(product.getName());
            billItem.setQty(lineReq.qty());
            billItem.setUnitPrice(product.getUnitPrice());
            billItem.setWarrantyMonths(product.getWarrantyMonths());

            for (String sn : serials) {
                SoldSerial sold = new SoldSerial();
                sold.setBillItem(billItem);
                sold.setProduct(product);
                sold.setCustomer(customer);
                sold.setSerialNumber(sn);
                sold.setWarrantyStart(today);
                sold.setWarrantyEnd(today.plusMonths(product.getWarrantyMonths()));
                billItem.getSerials().add(sold);
            }

            bill.getItems().add(billItem);
            subtotal = subtotal.add(product.getUnitPrice().multiply(BigDecimal.valueOf(lineReq.qty())));
        }

        // Discount handling (Role-governed!)
        BigDecimal discountPct = BigDecimal.ZERO;
        BigDecimal discountAmount = BigDecimal.ZERO;
        String discountReason = null;
        String discountApprovedBy = null;

        if ("ADMIN".equals(cashier.getRole()) && req.instantDiscountPct() != null && req.instantDiscountPct().compareTo(BigDecimal.ZERO) > 0) {
            discountPct = req.instantDiscountPct();
            discountAmount = subtotal.multiply(discountPct).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            discountReason = (req.instantDiscountReason() != null && !req.instantDiscountReason().isBlank())
                    ? req.instantDiscountReason() : "Instant Owner Discount";
            discountApprovedBy = cashier.getFullName();
        } else if (req.discountRequestId() != null) {
            DiscountRequest dr = discountRequestRepository.findById(req.discountRequestId())
                    .orElseThrow(() -> new IllegalArgumentException("Discount request not found"));
            if (!"APPROVED".equals(dr.getStatus())) {
                throw new IllegalStateException("Custom discount must be approved by an Admin before checkout.");
            }
            discountPct = dr.getDiscountPct();
            discountAmount = subtotal.multiply(discountPct).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            discountReason = dr.getReason();
            discountApprovedBy = dr.getDecidedBy() != null ? dr.getDecidedBy().getFullName() : "Admin";
            dr.setStatus("CONSUMED");
            discountRequestRepository.save(dr);
        }

        BigDecimal taxable = subtotal.subtract(discountAmount).max(BigDecimal.ZERO);
        BigDecimal vat = taxable.multiply(new BigDecimal("0.18")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = taxable.add(vat).setScale(2, RoundingMode.HALF_UP);

        bill.setSubtotal(subtotal.setScale(2, RoundingMode.HALF_UP));
        bill.setDiscountPct(discountPct);
        bill.setDiscountAmount(discountAmount);
        bill.setDiscountReason(discountReason);
        bill.setDiscountApprovedBy(discountApprovedBy);
        bill.setVatAmount(vat);
        bill.setTotalAmount(total);

        Bill saved = billRepository.save(bill);

        // Trigger async low-stock alerts
        List<String> triggeredNames = new ArrayList<>();
        for (Product low : lowStockAlerts) {
            triggeredNames.add(low.getShortName());
            emailAlertService.sendLowStockAlert(low);
        }

        return mapper.toBillDto(saved, triggeredNames);
    }
}
