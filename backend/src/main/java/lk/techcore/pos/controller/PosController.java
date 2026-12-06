package lk.techcore.pos.controller;

import jakarta.validation.Valid;
import lk.techcore.pos.config.UserPrincipal;
import lk.techcore.pos.dto.Dtos.*;
import lk.techcore.pos.entity.Bill;
import lk.techcore.pos.repository.BillRepository;
import lk.techcore.pos.repository.ProductRepository;
import lk.techcore.pos.service.BillingService;
import lk.techcore.pos.service.CompatibilityService;
import lk.techcore.pos.service.DtoMapper;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/pos")
public class PosController {

    private final CompatibilityService compatibilityService;
    private final BillingService billingService;
    private final BillRepository billRepository;
    private final ProductRepository productRepository;
    private final DtoMapper mapper;

    public PosController(
            CompatibilityService compatibilityService,
            BillingService billingService,
            BillRepository billRepository,
            ProductRepository productRepository,
            DtoMapper mapper
    ) {
        this.compatibilityService = compatibilityService;
        this.billingService = billingService;
        this.billRepository = billRepository;
        this.productRepository = productRepository;
        this.mapper = mapper;
    }

    @GetMapping("/next-bill-number")
    public Map<String, Integer> nextBillNumber() {
        return Map.of("nextBillNumber", billRepository.findMaxBillNumber() + 1);
    }

    @PostMapping("/check-compatibility")
    @Transactional(readOnly = true)
    public CompatCheckResponse checkCompatibility(@Valid @RequestBody CompatCheckRequest req) {
        return compatibilityService.evaluate(req.productIds());
    }

    @PostMapping("/bills")
    public BillDto createBill(@Valid @RequestBody CreateBillRequest req, @AuthenticationPrincipal UserPrincipal principal) {
        return billingService.completeSale(req, principal);
    }

    @GetMapping("/bills/my-recent")
    @Transactional(readOnly = true)
    public Map<String, Object> myRecent(@AuthenticationPrincipal UserPrincipal principal) {
        List<Bill> myBills = billRepository.findByCashierIdOrderByCreatedAtDesc(principal.getId());
        LocalDate today = LocalDate.now();
        List<Bill> todayBills = myBills.stream().filter(b -> today.equals(b.getBillDate())).toList();
        BigDecimal todaySales = todayBills.stream().map(Bill::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        long myPendingItems = productRepository.findByStatusOrderByIdAsc("PENDING").stream()
                .filter(p -> p.getSubmittedBy() != null && p.getSubmittedBy().getId().equals(principal.getId()))
                .count();

        return Map.of(
                "myBillsToday", todayBills.size(),
                "myCounterSalesToday", todaySales,
                "myPendingItems", myPendingItems,
                "recentBills", myBills.stream().limit(10).map(b -> mapper.toBillDto(b, List.of())).toList()
        );
    }

    @GetMapping("/bills/{billNo}")
    @Transactional(readOnly = true)
    public BillDto getBill(@PathVariable Integer billNo) {
        Bill bill = billRepository.findByBillNumber(billNo)
                .orElseThrow(() -> new IllegalArgumentException("Bill #" + billNo + " not found"));
        return mapper.toBillDto(bill, List.of());
    }
}
