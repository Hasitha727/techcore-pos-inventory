package lk.techcore.pos.controller;

import jakarta.validation.Valid;
import lk.techcore.pos.dto.Dtos.*;
import lk.techcore.pos.entity.*;
import lk.techcore.pos.repository.*;
import lk.techcore.pos.service.DtoMapper;
import lk.techcore.pos.service.ReportExportService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api")
public class AdminController {

    private final BillRepository billRepo;
    private final ProductRepository productRepo;
    private final DiscountRequestRepository discountRepo;
    private final DamageReportRepository damageRepo;
    private final CustomerRepository customerRepo;
    private final SoldSerialRepository serialRepo;
    private final UserRepository userRepo;
    private final EmailAlertLogRepository alertRepo;
    private final PasswordEncoder passwordEncoder;
    private final ReportExportService reportExportService;
    private final DtoMapper mapper;

    public AdminController(
            BillRepository billRepo,
            ProductRepository productRepo,
            DiscountRequestRepository discountRepo,
            DamageReportRepository damageRepo,
            CustomerRepository customerRepo,
            SoldSerialRepository serialRepo,
            UserRepository userRepo,
            EmailAlertLogRepository alertRepo,
            PasswordEncoder passwordEncoder,
            ReportExportService reportExportService,
            DtoMapper mapper
    ) {
        this.billRepo = billRepo;
        this.productRepo = productRepo;
        this.discountRepo = discountRepo;
        this.damageRepo = damageRepo;
        this.customerRepo = customerRepo;
        this.serialRepo = serialRepo;
        this.userRepo = userRepo;
        this.alertRepo = alertRepo;
        this.passwordEncoder = passwordEncoder;
        this.reportExportService = reportExportService;
        this.mapper = mapper;
    }

    @GetMapping("/admin/dashboard")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public Map<String, Object> dashboard() {
        LocalDate today = LocalDate.now();
        LocalDate start = today.minusDays(6);

        List<Bill> weekBills = billRepo.findByBillDateBetweenOrderByBillDateAsc(start, today);
        List<Bill> todayBills = weekBills.stream().filter(b -> today.equals(b.getBillDate())).toList();

        BigDecimal todayRevenue = todayBills.stream().map(Bill::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal weekRevenue = weekBills.stream().map(Bill::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        DateTimeFormatter dayFmt = DateTimeFormatter.ofPattern("EEE");
        DateTimeFormatter dateFmt = DateTimeFormatter.ofPattern("dd MMM");
        List<Map<String, Object>> dailySeries = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            BigDecimal sum = weekBills.stream()
                    .filter(b -> d.equals(b.getBillDate()))
                    .map(Bill::getTotalAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            long count = weekBills.stream().filter(b -> d.equals(b.getBillDate())).count();
            dailySeries.add(Map.of(
                    "day", d.format(dayFmt),
                    "date", d.format(dateFmt),
                    "revenue", sum,
                    "bills", count,
                    "today", d.equals(today)
            ));
        }

        // Top selling parts across all bills (with Spare Parts & high-movers)
        Map<String, Map<String, Object>> spareAgg = new LinkedHashMap<>();
        for (Bill b : billRepo.findAllByOrderByCreatedAtDesc()) {
            for (BillItem item : b.getItems()) {
                String sku = item.getSkuSnapshot();
                spareAgg.compute(sku, (k, existing) -> {
                    int prevUnits = existing == null ? 0 : (int) existing.get("units");
                    BigDecimal prevRev = existing == null ? BigDecimal.ZERO : (BigDecimal) existing.get("revenue");
                    BigDecimal lineRev = item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQty()));
                    Map<String, Object> m = new HashMap<>();
                    m.put("sku", sku);
                    m.put("name", item.getNameSnapshot());
                    m.put("category", item.getProduct().getCategory());
                    m.put("units", prevUnits + item.getQty());
                    m.put("revenue", prevRev.add(lineRev));
                    return m;
                });
            }
        }
        List<Map<String, Object>> topParts = spareAgg.values().stream()
                .sorted((a, b) -> Integer.compare((int) b.get("units"), (int) a.get("units")))
                .limit(5)
                .toList();

        List<ProductDto> pendingItems = productRepo.findByStatusOrderByIdAsc("PENDING").stream()
                .map(mapper::toProductDto).toList();
        List<DiscountDto> pendingDiscounts = discountRepo.findByStatusOrderByCreatedAtDesc("PENDING").stream()
                .map(mapper::toDiscountDto).toList();
        int lowStockCount = productRepo.findLowStockApproved().size();
        long openDamages = damageRepo.countByStatusNot("REPLACED");

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("todayRevenue", todayRevenue);
        resp.put("todayBills", todayBills.size());
        resp.put("weekRevenue", weekRevenue);
        resp.put("pendingItems", pendingItems);
        resp.put("pendingDiscounts", pendingDiscounts);
        resp.put("lowStockCount", lowStockCount);
        resp.put("openDamagesCount", openDamages);
        resp.put("dailySeries", dailySeries);
        resp.put("topParts", topParts);
        return resp;
    }

    @GetMapping("/admin/sales-audit")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public Map<String, Object> salesAudit() {
        List<BillDto> bills = billRepo.findAllByOrderByCreatedAtDesc().stream()
                .limit(30)
                .map(b -> mapper.toBillDto(b, List.of()))
                .toList();
        List<DiscountDto> discounts = discountRepo.findAllByOrderByCreatedAtDesc().stream()
                .map(mapper::toDiscountDto)
                .toList();
        return Map.of("bills", bills, "discounts", discounts);
    }

    @GetMapping("/admin/reports/weekly")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> weeklyReport(@RequestParam(defaultValue = "pdf") String format) {
        String dateTag = LocalDate.now().toString();
        if ("csv".equalsIgnoreCase(format)) {
            byte[] csv = reportExportService.generateWeeklyCsv();
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=TechCore-Weekly-Report-" + dateTag + ".csv")
                    .contentType(MediaType.parseMediaType("text/csv"))
                    .body(csv);
        }
        byte[] pdf = reportExportService.generateWeeklyPdf();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=TechCore-Weekly-Report-" + dateTag + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    // --- Admin User Management CRUD ---
    @GetMapping("/admin/users")
    @PreAuthorize("hasRole('ADMIN')")
    public List<UserDto> listUsers() {
        return userRepo.findAll().stream()
                .sorted(Comparator.comparing(User::getId))
                .map(mapper::toUserDto)
                .toList();
    }

    @PostMapping("/admin/users")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public UserDto createUser(@Valid @RequestBody CreateUserRequest req) {
        if (userRepo.existsByEmailIgnoreCase(req.email().trim())) {
            throw new IllegalStateException("An account with email " + req.email().trim() + " already exists.");
        }
        User u = new User();
        u.setFullName(req.fullName().trim());
        u.setEmail(req.email().trim().toLowerCase());
        u.setRole(req.role().trim().toUpperCase());
        u.setActive(req.active());
        u.setOwner(false);
        String rawPw = (req.password() != null && !req.password().isBlank()) ? req.password() : "techcore123";
        u.setPasswordHash(passwordEncoder.encode(rawPw));
        return mapper.toUserDto(userRepo.save(u));
    }

    @PutMapping("/admin/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public UserDto updateUser(@PathVariable Long id, @Valid @RequestBody UpdateUserRequest req) {
        User u = userRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        u.setFullName(req.fullName().trim());
        u.setEmail(req.email().trim().toLowerCase());
        if (!u.isOwner()) {
            u.setRole(req.role().trim().toUpperCase());
            u.setActive(req.active());
        }
        if (req.password() != null && !req.password().isBlank()) {
            u.setPasswordHash(passwordEncoder.encode(req.password()));
        }
        return mapper.toUserDto(userRepo.save(u));
    }

    @DeleteMapping("/admin/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public void deleteUser(@PathVariable Long id) {
        User u = userRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (u.isOwner()) {
            throw new IllegalStateException("You cannot delete the primary shop owner account.");
        }
        u.setActive(false);
        userRepo.save(u);
    }

    // --- Unified Global Search (⌘K) & Notification Summary ---
    @GetMapping("/search")
    @Transactional(readOnly = true)
    public Map<String, Object> globalSearch(@RequestParam String q) {
        String query = q == null ? "" : q.trim().toLowerCase();
        if (query.length() < 2) {
            return Map.of("products", List.of(), "serials", List.of(), "customers", List.of(), "bills", List.of());
        }
        String digits = query.replaceAll("\\D", "");

        List<ProductDto> products = productRepo.findAllByOrderByIdAsc().stream()
                .filter(p -> p.getSku().toLowerCase().contains(query) || p.getName().toLowerCase().contains(query))
                .limit(4)
                .map(mapper::toProductDto)
                .toList();

        List<WarrantyItemDto> serials = serialRepo.findBySerialNumberContainingIgnoreCase(query).stream()
                .limit(4)
                .map(mapper::toWarrantyDto)
                .toList();

        List<CustomerSummaryDto> customers = customerRepo.findAllByOrderByCreatedAtDesc().stream()
                .filter(c -> c.getName().toLowerCase().contains(query)
                        || (digits.length() >= 3 && c.getPhone().replaceAll("\\D", "").contains(digits)))
                .limit(4)
                .map(mapper::toCustomerSummary)
                .toList();

        List<BillDto> bills = billRepo.findAllByOrderByCreatedAtDesc().stream()
                .filter(b -> String.valueOf(b.getBillNumber()).contains(query)
                        || b.getInvoiceNumber().toLowerCase().contains(query))
                .limit(3)
                .map(b -> mapper.toBillDto(b, List.of()))
                .toList();

        return Map.of("products", products, "serials", serials, "customers", customers, "bills", bills);
    }

    @GetMapping("/notifications")
    @Transactional(readOnly = true)
    public Map<String, Object> notifications() {
        List<ProductDto> pendingItems = productRepo.findByStatusOrderByIdAsc("PENDING").stream()
                .map(mapper::toProductDto).toList();
        List<DiscountDto> pendingDiscounts = discountRepo.findByStatusOrderByCreatedAtDesc("PENDING").stream()
                .map(mapper::toDiscountDto).toList();
        List<EmailAlertDto> alerts = alertRepo.findTop50ByOrderBySentAtDesc().stream()
                .limit(5).map(mapper::toAlertDto).toList();
        int lowStockCount = productRepo.findLowStockApproved().size();
        return Map.of(
                "pendingItems", pendingItems,
                "pendingDiscounts", pendingDiscounts,
                "alerts", alerts,
                "lowStockCount", lowStockCount,
                "totalBadge", pendingItems.size() + pendingDiscounts.size() + Math.min(alerts.size(), 3)
        );
    }
}
