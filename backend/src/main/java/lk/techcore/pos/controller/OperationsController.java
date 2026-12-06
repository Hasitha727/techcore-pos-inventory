package lk.techcore.pos.controller;

import jakarta.validation.Valid;
import lk.techcore.pos.config.UserPrincipal;
import lk.techcore.pos.dto.Dtos.*;
import lk.techcore.pos.entity.*;
import lk.techcore.pos.repository.*;
import lk.techcore.pos.service.DtoMapper;
import lk.techcore.pos.service.EmailAlertService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class OperationsController {

    private final ProductRepository productRepo;
    private final ReorderRecommendationRepository reorderRepo;
    private final DamageReportRepository damageRepo;
    private final BusinessNoteRepository noteRepo;
    private final EmailAlertLogRepository alertRepo;
    private final UserRepository userRepo;
    private final EmailAlertService emailAlertService;
    private final DtoMapper mapper;

    public OperationsController(
            ProductRepository productRepo,
            ReorderRecommendationRepository reorderRepo,
            DamageReportRepository damageRepo,
            BusinessNoteRepository noteRepo,
            EmailAlertLogRepository alertRepo,
            UserRepository userRepo,
            EmailAlertService emailAlertService,
            DtoMapper mapper
    ) {
        this.productRepo = productRepo;
        this.reorderRepo = reorderRepo;
        this.damageRepo = damageRepo;
        this.noteRepo = noteRepo;
        this.alertRepo = alertRepo;
        this.userRepo = userRepo;
        this.emailAlertService = emailAlertService;
        this.mapper = mapper;
    }

    // --- Reorders & Low-Stock Email Alerts ---
    @GetMapping("/reorders/low-stock")
    @Transactional(readOnly = true)
    public List<ProductDto> lowStock() {
        return productRepo.findLowStockApproved().stream().map(mapper::toProductDto).toList();
    }

    @GetMapping("/reorders")
    @Transactional(readOnly = true)
    public List<ReorderDto> listReorders() {
        return reorderRepo.findAllByOrderByCreatedAtDesc().stream().map(mapper::toReorderDto).toList();
    }

    @PostMapping("/reorders/recommend")
    @Transactional
    public ReorderDto recommendReorder(@Valid @RequestBody CreateReorderRequest req, @AuthenticationPrincipal UserPrincipal principal) {
        Product p = productRepo.findById(req.productId())
                .orElseThrow(() -> new IllegalArgumentException("Product not found"));
        User u = userRepo.findById(principal.getId()).orElseThrow();

        ReorderRecommendation r = new ReorderRecommendation();
        r.setProduct(p);
        r.setRecommendedQty(req.recommendedQty());
        r.setPriority(req.priority() != null && !req.priority().isBlank() ? req.priority().toUpperCase() : "HIGH");
        r.setSupplierName(req.supplierName() != null && !req.supplierName().isBlank() ? req.supplierName() : "Lanka Tech Imports (Pvt) Ltd");
        r.setNote(req.note() != null && !req.note().isBlank() ? req.note().trim() : "Low stock counter recommendation");
        r.setStatus("SUBMITTED");
        r.setRequestedBy(u);
        return mapper.toReorderDto(reorderRepo.save(r));
    }

    @PatchMapping("/reorders/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ReorderDto updateReorderStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        ReorderRecommendation r = reorderRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Reorder recommendation not found"));
        String status = body.getOrDefault("status", "ORDERED").toUpperCase();
        r.setStatus(status);
        if ("RECEIVED".equals(status)) {
            Product p = r.getProduct();
            p.setStock(p.getStock() + r.getRecommendedQty());
            productRepo.save(p);
        }
        return mapper.toReorderDto(reorderRepo.save(r));
    }

    @PostMapping("/reorders/send-email")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public EmailAlertDto sendBatchEmail(@RequestBody(required = false) Map<String, String> body) {
        String recipient = body != null ? body.get("recipient") : null;
        List<Product> low = productRepo.findLowStockApproved();
        EmailAlertLog log = emailAlertService.sendBatchReorderAlert(low, recipient);
        return mapper.toAlertDto(log);
    }

    @GetMapping("/alerts")
    @Transactional(readOnly = true)
    public List<EmailAlertDto> listAlerts() {
        return alertRepo.findTop50ByOrderBySentAtDesc().stream().map(mapper::toAlertDto).toList();
    }

    // --- Damages & Supplier RMA ---
    @GetMapping("/damages")
    @Transactional(readOnly = true)
    public List<DamageDto> listDamages() {
        return damageRepo.findAllByOrderByCreatedAtDesc().stream().map(mapper::toDamageDto).toList();
    }

    @PostMapping("/damages")
    @Transactional
    public DamageDto logDamage(@Valid @RequestBody CreateDamageRequest req, @AuthenticationPrincipal UserPrincipal principal) {
        Product p = productRepo.findById(req.productId())
                .orElseThrow(() -> new IllegalArgumentException("Product not found"));
        User u = userRepo.findById(principal.getId()).orElseThrow();

        // Remove damaged unit from sellable stock if available
        if (p.getStock() > 0) {
            boolean wasLow = p.isLowStock();
            p.setStock(p.getStock() - 1);
            productRepo.save(p);
            if (!wasLow && p.isLowStock()) {
                emailAlertService.sendLowStockAlert(p);
            }
        }

        DamageReport dr = new DamageReport();
        dr.setProduct(p);
        dr.setSerialNumber(req.serialNumber().trim().toUpperCase());
        String fullReason = req.reason().trim();
        if (req.details() != null && !req.details().isBlank()) {
            fullReason += ": " + req.details().trim();
        }
        dr.setReason(fullReason);
        dr.setSupplierName(req.supplierName().trim());
        dr.setStatus("NOT_RAISED");
        dr.setLoggedBy(u);
        return mapper.toDamageDto(damageRepo.save(dr));
    }

    @PatchMapping("/damages/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public DamageDto updateDamageStatus(@PathVariable Long id, @Valid @RequestBody UpdateRmaRequest req) {
        DamageReport dr = damageRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Damage report not found"));
        String prev = dr.getStatus();
        String next = req.status().trim().toUpperCase();
        dr.setStatus(next);
        if (req.rmaNumber() != null && !req.rmaNumber().isBlank()) {
            dr.setRmaNumber(req.rmaNumber().trim().toUpperCase());
        } else if ("RMA_PENDING".equals(next) && (dr.getRmaNumber() == null || dr.getRmaNumber().isBlank())) {
            dr.setRmaNumber("RMA-2026-" + String.format("%04d", dr.getId() + 100));
        }
        // If supplier replaced the defective unit, return 1 healthy unit to sellable stock
        if (!"REPLACED".equals(prev) && "REPLACED".equals(next)) {
            Product p = dr.getProduct();
            p.setStock(p.getStock() + 1);
            productRepo.save(p);
        }
        return mapper.toDamageDto(damageRepo.save(dr));
    }

    // --- Business & Shift Notes ---
    @GetMapping("/notes")
    @Transactional(readOnly = true)
    public List<NoteDto> listNotes() {
        return noteRepo.findAllByOrderByPinnedDescCreatedAtDesc().stream().map(mapper::toNoteDto).toList();
    }

    @PostMapping("/notes")
    @Transactional
    public NoteDto createNote(@Valid @RequestBody CreateNoteRequest req, @AuthenticationPrincipal UserPrincipal principal) {
        User u = userRepo.findById(principal.getId()).orElseThrow();
        BusinessNote n = new BusinessNote();
        n.setAuthor(u);
        n.setNoteType(req.noteType().trim().toUpperCase());
        n.setBody(req.body().trim());
        n.setPinned("ADMIN".equals(u.getRole()) && req.pinned());
        return mapper.toNoteDto(noteRepo.save(n));
    }

    @PatchMapping("/notes/{id}/pin")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public NoteDto togglePin(@PathVariable Long id) {
        BusinessNote n = noteRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Note not found"));
        n.setPinned(!n.isPinned());
        return mapper.toNoteDto(noteRepo.save(n));
    }

    @DeleteMapping("/notes/{id}")
    @Transactional
    public void deleteNote(@PathVariable Long id, @AuthenticationPrincipal UserPrincipal principal) {
        BusinessNote n = noteRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Note not found"));
        if (!"ADMIN".equals(principal.getRole()) && !n.getAuthor().getId().equals(principal.getId())) {
            throw new IllegalStateException("You can only delete your own notes.");
        }
        noteRepo.delete(n);
    }
}
