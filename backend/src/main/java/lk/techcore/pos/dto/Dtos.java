package lk.techcore.pos.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public final class Dtos {
    private Dtos() {}

    // --- Auth ---
    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password,
            String portal, // "staff" or "admin"
            Integer counterTerminal,
            String workspaceMode
    ) {}

    public record UserDto(
            Long id,
            String fullName,
            String email,
            String role,
            boolean owner,
            boolean active,
            String lastActive
    ) {}

    public record LoginResponse(
            String token,
            UserDto user,
            Integer counterTerminal,
            String workspaceMode
    ) {}

    // --- Products ---
    public record ProductDto(
            Long id,
            String sku,
            String name,
            String shortName,
            String category,
            List<String> specs,
            Map<String, Object> compat,
            BigDecimal costPrice,
            BigDecimal unitPrice,
            Integer stock,
            Integer reorderLevel,
            Integer warrantyMonths,
            boolean serialTracked,
            String status,
            String submittedBy,
            String createdAt
    ) {}

    public record ProductUpsertRequest(
            @NotBlank String name,
            String shortName,
            @NotBlank String category,
            String sku,
            @NotNull @DecimalMin("1") BigDecimal unitPrice,
            BigDecimal costPrice,
            @NotNull @Min(0) Integer stock,
            @NotNull @Min(0) Integer reorderLevel,
            @NotNull @Min(0) Integer warrantyMonths,
            boolean serialTracked,
            List<String> specs,
            Map<String, Object> compat
    ) {}

    // --- Compatibility ---
    public record CompatCheckRequest(@NotEmpty List<Long> productIds) {}

    public record CompatIssue(
            String key,
            Long badProductId,
            String category,
            String message,
            Map<String, Object> need,
            Long suggestedSwapId,
            String suggestedSwapName
    ) {}

    public record CompatCheckResponse(
            boolean compatible,
            int checkedCount,
            List<CompatIssue> issues
    ) {}

    // --- POS & Bills ---
    public record BillItemRequest(
            @NotNull Long productId,
            @NotNull @Min(1) Integer qty,
            List<String> serials
    ) {}

    public record CreateBillRequest(
            Long customerId,
            @NotBlank String paymentMethod,
            Integer counterNo,
            Long discountRequestId,
            BigDecimal instantDiscountPct,
            String instantDiscountReason,
            @NotEmpty List<BillItemRequest> items
    ) {}

    public record BillItemDto(
            Long id,
            Long productId,
            String sku,
            String name,
            Integer qty,
            BigDecimal unitPrice,
            Integer warrantyMonths,
            List<String> serials
    ) {}

    public record CustomerSummaryDto(
            Long id,
            String name,
            String phone,
            String email,
            String city,
            String since,
            int billCount,
            BigDecimal lifetimeSpend,
            int activeWarranties
    ) {}

    public record BillDto(
            Long id,
            Integer billNumber,
            String invoiceNumber,
            Integer counterNo,
            String billDate,
            String time,
            String cashierName,
            String paymentMethod,
            BigDecimal subtotal,
            BigDecimal discountPct,
            BigDecimal discountAmount,
            String discountReason,
            String discountApprovedBy,
            BigDecimal vatAmount,
            BigDecimal totalAmount,
            CustomerSummaryDto customer,
            List<BillItemDto> items,
            List<String> lowStockTriggered
    ) {}

    // --- Customers & Warranty ---
    public record CreateCustomerRequest(
            @NotBlank String name,
            @NotBlank String phone,
            String email,
            String city
    ) {}

    public record WarrantyItemDto(
            String serialNumber,
            Long productId,
            String productName,
            String sku,
            Integer billNumber,
            String invoiceNumber,
            Long customerId,
            String customerName,
            String customerPhone,
            String purchaseDate,
            String warrantyExpiry,
            boolean active,
            long daysRemaining
    ) {}

    public record CustomerDetailDto(
            CustomerSummaryDto profile,
            List<WarrantyItemDto> warranties,
            List<BillDto> bills
    ) {}

    // --- Discounts ---
    public record CreateDiscountRequest(
            String billRef,
            String label,
            String customerName,
            @NotNull @DecimalMin("1") BigDecimal billSubtotal,
            @NotNull @DecimalMin("1") @DecimalMax("50") BigDecimal discountPct,
            @NotBlank String reason
    ) {}

    public record DiscountDto(
            Long id,
            String billRef,
            String label,
            String customerName,
            BigDecimal billSubtotal,
            BigDecimal discountPct,
            BigDecimal discountAmount,
            String reason,
            String status,
            String requestedBy,
            String decidedBy,
            String createdAt
    ) {}

    public record DecisionRequest(@NotBlank String decision) {}

    // --- Reorders, Damages, Notes, Alerts ---
    public record CreateReorderRequest(
            @NotNull Long productId,
            @NotNull @Min(1) Integer recommendedQty,
            String priority,
            String supplierName,
            String note
    ) {}

    public record ReorderDto(
            Long id,
            Long productId,
            String productName,
            String sku,
            Integer currentStock,
            Integer recommendedQty,
            String priority,
            String supplierName,
            String note,
            String status,
            String requestedBy,
            String createdAt
    ) {}

    public record CreateDamageRequest(
            @NotNull Long productId,
            @NotBlank String serialNumber,
            @NotBlank String reason,
            @NotBlank String supplierName,
            String details
    ) {}

    public record DamageDto(
            Long id,
            Long productId,
            String productName,
            String sku,
            String serialNumber,
            String reason,
            String supplierName,
            String rmaNumber,
            String status,
            String loggedBy,
            String createdAt
    ) {}

    public record UpdateRmaRequest(@NotBlank String status, String rmaNumber) {}

    public record CreateNoteRequest(@NotBlank String noteType, @NotBlank String body, boolean pinned) {}

    public record NoteDto(
            Long id,
            String authorName,
            String authorRole,
            String noteType,
            String body,
            boolean pinned,
            String createdAt
    ) {}

    public record EmailAlertDto(
            Long id,
            String recipientEmail,
            String subject,
            String alertType,
            Long productId,
            String productName,
            Integer stockSnapshot,
            Integer reorderLevel,
            String deliveryStatus,
            String sentAt
    ) {}

    // --- Users CRUD ---
    public record CreateUserRequest(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank String role,
            boolean active,
            String password
    ) {}

    public record UpdateUserRequest(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank String role,
            boolean active,
            String password
    ) {}
}
