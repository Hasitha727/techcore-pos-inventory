package lk.techcore.pos.controller;

import jakarta.validation.Valid;
import lk.techcore.pos.config.UserPrincipal;
import lk.techcore.pos.dto.Dtos.*;
import lk.techcore.pos.entity.DiscountRequest;
import lk.techcore.pos.entity.User;
import lk.techcore.pos.repository.DiscountRequestRepository;
import lk.techcore.pos.repository.UserRepository;
import lk.techcore.pos.service.DtoMapper;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/discounts")
public class DiscountController {

    private final DiscountRequestRepository discountRepo;
    private final UserRepository userRepo;
    private final DtoMapper mapper;

    public DiscountController(DiscountRequestRepository discountRepo, UserRepository userRepo, DtoMapper mapper) {
        this.discountRepo = discountRepo;
        this.userRepo = userRepo;
        this.mapper = mapper;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<DiscountDto> list(@AuthenticationPrincipal UserPrincipal principal) {
        List<DiscountRequest> rows = "ADMIN".equals(principal.getRole())
                ? discountRepo.findAllByOrderByCreatedAtDesc()
                : discountRepo.findByRequestedByIdOrderByCreatedAtDesc(principal.getId());
        return rows.stream().map(mapper::toDiscountDto).toList();
    }

    @GetMapping("/pending")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public List<DiscountDto> listPending() {
        return discountRepo.findByStatusOrderByCreatedAtDesc("PENDING").stream()
                .map(mapper::toDiscountDto)
                .toList();
    }

    @PostMapping("/request")
    @Transactional
    public DiscountDto create(@Valid @RequestBody CreateDiscountRequest req, @AuthenticationPrincipal UserPrincipal principal) {
        User requester = userRepo.findById(principal.getId()).orElseThrow();
        BigDecimal amount = req.billSubtotal().multiply(req.discountPct())
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

        DiscountRequest dr = new DiscountRequest();
        dr.setBillRef(req.billRef() != null ? req.billRef() : "POS");
        dr.setLabel(req.label() != null && !req.label().isBlank() ? req.label() : "Counter sale");
        dr.setCustomerName(req.customerName() != null && !req.customerName().isBlank() ? req.customerName() : "Walk-in customer");
        dr.setBillSubtotal(req.billSubtotal().setScale(2, RoundingMode.HALF_UP));
        dr.setDiscountPct(req.discountPct());
        dr.setDiscountAmount(amount);
        dr.setReason(req.reason().trim());
        dr.setRequestedBy(requester);

        if ("ADMIN".equals(requester.getRole())) {
            dr.setStatus("APPROVED");
            dr.setDecidedBy(requester);
            dr.setDecidedAt(LocalDateTime.now());
        } else {
            dr.setStatus("PENDING");
        }

        return mapper.toDiscountDto(discountRepo.save(dr));
    }

    @PatchMapping("/{id}/decision")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public DiscountDto decide(
            @PathVariable Long id,
            @Valid @RequestBody DecisionRequest req,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        DiscountRequest dr = discountRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Discount request not found"));
        User admin = userRepo.findById(principal.getId()).orElseThrow();
        String decision = req.decision().trim().toUpperCase();
        if (!List.of("APPROVED", "REJECTED").contains(decision)) {
            throw new IllegalArgumentException("Decision must be APPROVED or REJECTED");
        }
        dr.setStatus(decision);
        dr.setDecidedBy(admin);
        dr.setDecidedAt(LocalDateTime.now());
        return mapper.toDiscountDto(discountRepo.save(dr));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public void cancel(@PathVariable Long id) {
        discountRepo.findById(id).ifPresent(dr -> {
            if ("PENDING".equals(dr.getStatus())) {
                discountRepo.delete(dr);
            }
        });
    }
}
