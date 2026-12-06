package lk.techcore.pos.controller;

import jakarta.validation.Valid;
import lk.techcore.pos.config.UserPrincipal;
import lk.techcore.pos.dto.Dtos.*;
import lk.techcore.pos.entity.Product;
import lk.techcore.pos.entity.User;
import lk.techcore.pos.repository.ProductRepository;
import lk.techcore.pos.repository.UserRepository;
import lk.techcore.pos.service.DtoMapper;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private static final Map<String, String> CAT_PREFIX = Map.of(
            "CPUs", "CPU", "Motherboards", "MB", "RAM", "RAM",
            "GPUs", "GPU", "Storage", "SSD", "PSUs", "PSU",
            "Cases", "CAS", "Spare Parts", "SP"
    );

    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final DtoMapper mapper;

    public ProductController(ProductRepository productRepository, UserRepository userRepository, DtoMapper mapper) {
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.mapper = mapper;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<ProductDto> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false, defaultValue = "false") boolean lowStockOnly
    ) {
        String query = q == null ? "" : q.trim().toLowerCase();
        return productRepository.findAllByOrderByIdAsc().stream()
                .filter(p -> category == null || category.isBlank() || "All".equalsIgnoreCase(category) || p.getCategory().equalsIgnoreCase(category))
                .filter(p -> status == null || status.isBlank() || "All".equalsIgnoreCase(status) || p.getStatus().equalsIgnoreCase(status))
                .filter(p -> !lowStockOnly || ("APPROVED".equals(p.getStatus()) && p.isLowStock()))
                .filter(p -> query.isEmpty()
                        || p.getName().toLowerCase().contains(query)
                        || p.getSku().toLowerCase().contains(query)
                        || p.getSpecsJson().toLowerCase().contains(query))
                .map(mapper::toProductDto)
                .toList();
    }

    @PostMapping
    @Transactional
    public ProductDto create(@Valid @RequestBody ProductUpsertRequest req, @AuthenticationPrincipal UserPrincipal principal) {
        User actor = userRepository.findById(principal.getId()).orElseThrow();
        String sku = (req.sku() != null && !req.sku().isBlank()) ? req.sku().trim().toUpperCase() : generateSku(req.category(), req.name());
        if (productRepository.existsBySkuIgnoreCase(sku)) {
            sku = sku + "-" + (System.currentTimeMillis() % 1000);
        }

        Product p = new Product();
        p.setSku(sku);
        applyFields(p, req);

        if ("ADMIN".equals(actor.getRole())) {
            p.setStatus("APPROVED");
            p.setSubmittedBy(actor);
            p.setApprovedBy(actor);
        } else {
            p.setStatus("PENDING");
            p.setSubmittedBy(actor);
        }

        return mapper.toProductDto(productRepository.save(p));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ProductDto update(@PathVariable Long id, @Valid @RequestBody ProductUpsertRequest req) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Product not found"));
        if (req.sku() != null && !req.sku().isBlank()) {
            p.setSku(req.sku().trim().toUpperCase());
        }
        applyFields(p, req);
        return mapper.toProductDto(productRepository.save(p));
    }

    @PatchMapping("/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public Map<String, Object> decideApproval(
            @PathVariable Long id,
            @Valid @RequestBody DecisionRequest req,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Product not found"));
        User admin = userRepository.findById(principal.getId()).orElseThrow();

        if ("APPROVED".equalsIgnoreCase(req.decision())) {
            p.setStatus("APPROVED");
            p.setApprovedBy(admin);
            Product saved = productRepository.save(p);
            return Map.of("status", "APPROVED", "product", mapper.toProductDto(saved));
        } else if ("REJECTED".equalsIgnoreCase(req.decision())) {
            p.setStatus("REJECTED");
            p.setApprovedBy(admin);
            productRepository.save(p);
            return Map.of("status", "REJECTED", "id", id);
        }
        throw new IllegalArgumentException("Decision must be APPROVED or REJECTED");
    }

    private void applyFields(Product p, ProductUpsertRequest req) {
        String name = req.name().trim();
        p.setName(name);
        if (req.shortName() != null && !req.shortName().isBlank()) {
            p.setShortName(req.shortName().trim());
        } else {
            String[] parts = name.split("\\s+");
            p.setShortName(String.join(" ", Arrays.copyOfRange(parts, 0, Math.min(parts.length, 4))));
        }
        p.setCategory(req.category().trim());
        p.setUnitPrice(req.unitPrice().setScale(2, RoundingMode.HALF_UP));
        p.setCostPrice(req.costPrice() != null ? req.costPrice() : req.unitPrice().multiply(new BigDecimal("0.85")).setScale(2, RoundingMode.HALF_UP));
        p.setStock(req.stock());
        p.setReorderLevel(req.reorderLevel());
        p.setWarrantyMonths(req.warrantyMonths());
        p.setSerialTracked(req.serialTracked());
        p.setSpecsJson(mapper.toJson(req.specs() != null ? req.specs() : List.of()));
        p.setCompatJson(mapper.toJson(req.compat() != null ? req.compat() : Map.of()));
    }

    private String generateSku(String cat, String name) {
        String prefix = CAT_PREFIX.getOrDefault(cat, "ITM");
        String[] words = name.trim().split("\\s+");
        String w1 = words.length > 0 ? words[0].replaceAll("[^A-Za-z0-9]", "").toUpperCase() : "NEW";
        String wLast = words.length > 1 ? words[words.length - 1].replaceAll("[^A-Za-z0-9]", "").toUpperCase() : "001";
        return prefix + "-" + w1.substring(0, Math.min(3, w1.length())) + "-" + wLast.substring(0, Math.min(6, wLast.length()));
    }
}
