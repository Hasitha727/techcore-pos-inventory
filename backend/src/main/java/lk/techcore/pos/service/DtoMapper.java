package lk.techcore.pos.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lk.techcore.pos.dto.Dtos.*;
import lk.techcore.pos.entity.*;
import lk.techcore.pos.repository.BillRepository;
import lk.techcore.pos.repository.SoldSerialRepository;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Component
public class DtoMapper {
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("hh:mm a");
    private static final DateTimeFormatter DT_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");
    private final ObjectMapper objectMapper;
    private final BillRepository billRepository;
    private final SoldSerialRepository soldSerialRepository;

    public DtoMapper(ObjectMapper objectMapper, BillRepository billRepository, SoldSerialRepository soldSerialRepository) {
        this.objectMapper = objectMapper;
        this.billRepository = billRepository;
        this.soldSerialRepository = soldSerialRepository;
    }

    public List<String> parseSpecs(String json) {
        try {
            if (json == null || json.isBlank()) return List.of();
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return List.of();
        }
    }

    public Map<String, Object> parseCompat(String json) {
        try {
            if (json == null || json.isBlank()) return Map.of();
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Map.of();
        }
    }

    public String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            return "{}";
        }
    }

    public UserDto toUserDto(User u) {
        String last = u.getLastActiveAt() == null ? "Never" : formatRelative(u.getLastActiveAt());
        return new UserDto(u.getId(), u.getFullName(), u.getEmail(), u.getRole(), u.isOwner(), u.isActive(), last);
    }

    public ProductDto toProductDto(Product p) {
        return new ProductDto(
                p.getId(), p.getSku(), p.getName(), p.getShortName(), p.getCategory(),
                parseSpecs(p.getSpecsJson()), parseCompat(p.getCompatJson()),
                p.getCostPrice(), p.getUnitPrice(), p.getStock(), p.getReorderLevel(),
                p.getWarrantyMonths(), p.isSerialTracked(), p.getStatus(),
                p.getSubmittedBy() != null ? p.getSubmittedBy().getFullName() : null,
                p.getCreatedAt() != null ? p.getCreatedAt().format(DT_FMT) : ""
        );
    }

    public CustomerSummaryDto toCustomerSummary(Customer c) {
        List<Bill> bills = billRepository.findByCustomerIdOrderByCreatedAtDesc(c.getId());
        BigDecimal spend = bills.stream().map(Bill::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        LocalDate today = LocalDate.now();
        int activeWarranties = (int) soldSerialRepository.findByCustomerIdOrderByWarrantyEndDesc(c.getId())
                .stream().filter(s -> !s.getWarrantyEnd().isBefore(today)).count();
        return new CustomerSummaryDto(
                c.getId(), c.getName(), c.getPhone(), c.getEmail(), c.getCity(),
                c.getCustomerSince().toString(), bills.size(), spend, activeWarranties
        );
    }

    public BillDto toBillDto(Bill b, List<String> lowStockTriggered) {
        CustomerSummaryDto cust = b.getCustomer() != null ? toCustomerSummary(b.getCustomer()) : null;
        List<BillItemDto> items = b.getItems().stream().map(item -> new BillItemDto(
                item.getId(),
                item.getProduct().getId(),
                item.getSkuSnapshot(),
                item.getNameSnapshot(),
                item.getQty(),
                item.getUnitPrice(),
                item.getWarrantyMonths(),
                item.getSerials().stream().map(SoldSerial::getSerialNumber).toList()
        )).toList();

        return new BillDto(
                b.getId(), b.getBillNumber(), b.getInvoiceNumber(), b.getCounterNo(),
                b.getBillDate().toString(),
                b.getCreatedAt() != null ? b.getCreatedAt().format(TIME_FMT) : "—",
                b.getCashier().getFullName(), b.getPaymentMethod(),
                b.getSubtotal(), b.getDiscountPct(), b.getDiscountAmount(),
                b.getDiscountReason(), b.getDiscountApprovedBy(),
                b.getVatAmount(), b.getTotalAmount(),
                cust, items, lowStockTriggered == null ? List.of() : lowStockTriggered
        );
    }

    public WarrantyItemDto toWarrantyDto(SoldSerial s) {
        LocalDate today = LocalDate.now();
        long days = ChronoUnit.DAYS.between(today, s.getWarrantyEnd());
        boolean active = !s.getWarrantyEnd().isBefore(today);
        Bill bill = s.getBillItem().getBill();
        return new WarrantyItemDto(
                s.getSerialNumber(),
                s.getProduct().getId(),
                s.getProduct().getName(),
                s.getProduct().getSku(),
                bill.getBillNumber(),
                bill.getInvoiceNumber(),
                s.getCustomer() != null ? s.getCustomer().getId() : null,
                s.getCustomer() != null ? s.getCustomer().getName() : "Walk-in customer",
                s.getCustomer() != null ? s.getCustomer().getPhone() : "—",
                s.getWarrantyStart().toString(),
                s.getWarrantyEnd().toString(),
                active,
                days
        );
    }

    public DiscountDto toDiscountDto(DiscountRequest d) {
        return new DiscountDto(
                d.getId(), d.getBillRef(), d.getLabel(), d.getCustomerName(),
                d.getBillSubtotal(), d.getDiscountPct(), d.getDiscountAmount(),
                d.getReason(), d.getStatus(),
                d.getRequestedBy().getFullName(),
                d.getDecidedBy() != null ? d.getDecidedBy().getFullName() : null,
                d.getCreatedAt() != null ? d.getCreatedAt().format(TIME_FMT) : ""
        );
    }

    public ReorderDto toReorderDto(ReorderRecommendation r) {
        return new ReorderDto(
                r.getId(), r.getProduct().getId(), r.getProduct().getName(), r.getProduct().getSku(),
                r.getProduct().getStock(), r.getRecommendedQty(), r.getPriority(),
                r.getSupplierName(), r.getNote(), r.getStatus(),
                r.getRequestedBy().getFullName(),
                r.getCreatedAt() != null ? r.getCreatedAt().format(DT_FMT) : ""
        );
    }

    public DamageDto toDamageDto(DamageReport d) {
        return new DamageDto(
                d.getId(), d.getProduct().getId(), d.getProduct().getName(), d.getProduct().getSku(),
                d.getSerialNumber(), d.getReason(), d.getSupplierName(), d.getRmaNumber(),
                d.getStatus(), d.getLoggedBy().getFullName(),
                d.getCreatedAt() != null ? d.getCreatedAt().format(DT_FMT) : ""
        );
    }

    public NoteDto toNoteDto(BusinessNote n) {
        return new NoteDto(
                n.getId(), n.getAuthor().getFullName(), n.getAuthor().getRole(),
                n.getNoteType(), n.getBody(), n.isPinned(),
                n.getCreatedAt() != null ? formatRelative(n.getCreatedAt()) : ""
        );
    }

    public EmailAlertDto toAlertDto(EmailAlertLog e) {
        return new EmailAlertDto(
                e.getId(), e.getRecipientEmail(), e.getSubject(), e.getAlertType(),
                e.getProduct() != null ? e.getProduct().getId() : null,
                e.getProduct() != null ? e.getProduct().getName() : "System Digest",
                e.getStockSnapshot(),
                e.getProduct() != null ? e.getProduct().getReorderLevel() : null,
                e.getDeliveryStatus(),
                e.getSentAt() != null ? formatRelative(e.getSentAt()) : ""
        );
    }

    public String formatRelative(LocalDateTime dt) {
        long mins = ChronoUnit.MINUTES.between(dt, LocalDateTime.now());
        if (mins < 2) return "Just now";
        if (mins < 60) return mins + " min ago";
        if (dt.toLocalDate().equals(LocalDate.now())) return "Today " + dt.format(TIME_FMT);
        if (dt.toLocalDate().equals(LocalDate.now().minusDays(1))) return "Yesterday " + dt.format(TIME_FMT);
        return dt.format(DT_FMT);
    }
}
