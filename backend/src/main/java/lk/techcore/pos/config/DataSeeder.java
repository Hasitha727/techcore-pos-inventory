package lk.techcore.pos.config;

import lk.techcore.pos.entity.*;
import lk.techcore.pos.repository.*;
import lk.techcore.pos.service.DtoMapper;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepo;
    private final ProductRepository productRepo;
    private final CustomerRepository customerRepo;
    private final BillRepository billRepo;
    private final DiscountRequestRepository discountRepo;
    private final ReorderRecommendationRepository reorderRepo;
    private final DamageReportRepository damageRepo;
    private final BusinessNoteRepository noteRepo;
    private final EmailAlertLogRepository alertRepo;
    private final PasswordEncoder passwordEncoder;
    private final DtoMapper mapper;

    public DataSeeder(
            UserRepository userRepo,
            ProductRepository productRepo,
            CustomerRepository customerRepo,
            BillRepository billRepo,
            DiscountRequestRepository discountRepo,
            ReorderRecommendationRepository reorderRepo,
            DamageReportRepository damageRepo,
            BusinessNoteRepository noteRepo,
            EmailAlertLogRepository alertRepo,
            PasswordEncoder passwordEncoder,
            DtoMapper mapper
    ) {
        this.userRepo = userRepo;
        this.productRepo = productRepo;
        this.customerRepo = customerRepo;
        this.billRepo = billRepo;
        this.discountRepo = discountRepo;
        this.reorderRepo = reorderRepo;
        this.damageRepo = damageRepo;
        this.noteRepo = noteRepo;
        this.alertRepo = alertRepo;
        this.passwordEncoder = passwordEncoder;
        this.mapper = mapper;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepo.count() > 0) return;

        String pw = passwordEncoder.encode("techcore123");
        User ruwan = saveUser("Ruwan Jayasinghe", "ruwan@techcore.lk", pw, "ADMIN", true, true, LocalDateTime.now());
        User kasun = saveUser("Kasun Perera", "kasun@techcore.lk", pw, "STAFF", false, true, LocalDateTime.now().minusMinutes(5));
        User sachini = saveUser("Sachini Herath", "sachini@techcore.lk", pw, "STAFF", false, true, LocalDateTime.now().minusMinutes(22));
        saveUser("Dinithi Rathnayake", "accounts@techcore.lk", pw, "ADMIN", false, true, LocalDateTime.now().minusDays(1));
        saveUser("Hasitha Bandara", "hasitha@techcore.lk", pw, "STAFF", false, false, LocalDateTime.now().minusDays(45));

        Map<String, Product> p = new LinkedHashMap<>();
        p.put("p1", saveProduct("CPU-INT-14700K", "Intel Core i7-14700K", "Intel i7-14700K", "CPUs", List.of("LGA1700", "20C/28T", "125W"), Map.of("socket", "LGA1700", "tdp", 253), 128500, 6, 3, 36, true, "APPROVED", ruwan, ruwan));
        p.put("p2", saveProduct("CPU-INT-14400F", "Intel Core i5-14400F", "Intel i5-14400F", "CPUs", List.of("LGA1700", "10C/16T", "65W"), Map.of("socket", "LGA1700", "tdp", 148), 62500, 11, 4, 36, true, "APPROVED", ruwan, ruwan));
        p.put("p3", saveProduct("CPU-AMD-7600", "AMD Ryzen 5 7600", "Ryzen 5 7600", "CPUs", List.of("AM5", "6C/12T", "65W"), Map.of("socket", "AM5", "tdp", 88), 64900, 8, 3, 36, true, "APPROVED", ruwan, ruwan));
        p.put("p4", saveProduct("CPU-AMD-7800X3D", "AMD Ryzen 7 7800X3D", "Ryzen 7 7800X3D", "CPUs", List.of("AM5", "8C/16T", "120W"), Map.of("socket", "AM5", "tdp", 162), 142000, 2, 3, 36, true, "APPROVED", ruwan, ruwan));

        p.put("p5", saveProduct("MB-ASU-Z790E", "ASUS ROG Strix Z790-E Gaming WiFi", "ASUS Z790", "Motherboards", List.of("LGA1700", "DDR5", "ATX"), Map.of("socket", "LGA1700", "ramType", "DDR5", "formFactor", "ATX"), 158000, 4, 2, 36, true, "APPROVED", ruwan, ruwan));
        p.put("p6", saveProduct("MB-MSI-B760MD4", "MSI PRO B760M-A DDR4", "MSI B760M", "Motherboards", List.of("LGA1700", "DDR4", "mATX"), Map.of("socket", "LGA1700", "ramType", "DDR4", "formFactor", "mATX"), 48500, 9, 3, 36, true, "APPROVED", ruwan, ruwan));
        p.put("p7", saveProduct("MB-GIG-B650E", "Gigabyte B650 AORUS Elite AX", "Gigabyte B650", "Motherboards", List.of("AM5", "DDR5", "ATX"), Map.of("socket", "AM5", "ramType", "DDR5", "formFactor", "ATX"), 79500, 5, 2, 36, true, "APPROVED", ruwan, ruwan));
        p.put("p8", saveProduct("MB-ASU-B550", "ASUS TUF Gaming B550-Plus", "ASUS B550", "Motherboards", List.of("AM4", "DDR4", "ATX"), Map.of("socket", "AM4", "ramType", "DDR4", "formFactor", "ATX"), 39800, 1, 2, 36, true, "APPROVED", ruwan, ruwan));

        p.put("p9", saveProduct("RAM-COR-16D4", "Corsair Vengeance LPX 16GB (2x8GB) DDR4-3200", "Corsair 16GB DDR4 RAM", "RAM", List.of("DDR4", "3200MHz", "2x8GB"), Map.of("ramType", "DDR4"), 13900, 14, 5, 60, true, "APPROVED", ruwan, ruwan));
        p.put("p10", saveProduct("RAM-KIN-32D5", "Kingston FURY Beast 32GB (2x16GB) DDR5-6000", "Kingston 32GB DDR5 RAM", "RAM", List.of("DDR5", "6000MHz", "2x16GB"), Map.of("ramType", "DDR5"), 36500, 7, 3, 60, true, "APPROVED", ruwan, ruwan));
        p.put("p11", saveProduct("RAM-GSK-32D5", "G.Skill Trident Z5 RGB 32GB DDR5-6400", "G.Skill 32GB DDR5 RAM", "RAM", List.of("DDR5", "6400MHz", "RGB"), Map.of("ramType", "DDR5"), 44200, 3, 3, 60, true, "APPROVED", ruwan, ruwan));
        p.put("p12", saveProduct("RAM-ADT-8SO", "ADATA 8GB DDR4-3200 SO-DIMM", "ADATA 8GB SO-DIMM", "RAM", List.of("DDR4", "SO-DIMM", "Laptop"), Map.of("ramType", "DDR4 SO-DIMM"), 6200, 22, 6, 36, true, "APPROVED", ruwan, ruwan));

        p.put("p13", saveProduct("GPU-MSI-4060", "MSI GeForce RTX 4060 Ventus 2X 8GB", "RTX 4060", "GPUs", List.of("8GB GDDR6", "115W", "PCIe 4.0"), Map.of("tdp", 115), 112000, 5, 2, 36, true, "APPROVED", ruwan, ruwan));
        p.put("p14", saveProduct("GPU-ASU-4070S", "ASUS Dual GeForce RTX 4070 Super 12GB", "RTX 4070 Super", "GPUs", List.of("12GB GDDR6X", "220W", "PCIe 4.0"), Map.of("tdp", 220), 218000, 3, 2, 36, true, "PENDING", kasun, null));
        p.put("p15", saveProduct("GPU-SAP-7800XT", "Sapphire Pulse Radeon RX 7800 XT 16GB", "RX 7800 XT", "GPUs", List.of("16GB GDDR6", "263W", "PCIe 4.0"), Map.of("tdp", 263), 189000, 2, 2, 36, true, "APPROVED", ruwan, ruwan));

        p.put("p16", saveProduct("SSD-SAM-990P1", "Samsung 990 PRO 1TB NVMe", "Samsung 990 PRO 1TB", "Storage", List.of("M.2 NVMe", "PCIe 4.0", "7450MB/s"), Map.of(), 38500, 12, 4, 60, true, "APPROVED", ruwan, ruwan));
        p.put("p17", saveProduct("SSD-WD-SN580", "WD Blue SN580 500GB NVMe", "WD SN580 500GB", "Storage", List.of("M.2 NVMe", "PCIe 4.0", "4000MB/s"), Map.of(), 14800, 18, 6, 60, true, "APPROVED", ruwan, ruwan));
        p.put("p18", saveProduct("HDD-SEA-2TB", "Seagate BarraCuda 2TB 7200RPM", "Seagate 2TB HDD", "Storage", List.of("3.5\" SATA", "7200RPM", "256MB"), Map.of(), 19500, 4, 3, 24, true, "APPROVED", ruwan, ruwan));
        p.put("p19", saveProduct("SSD-LEX-NM790", "Lexar NM790 2TB NVMe", "Lexar NM790 2TB", "Storage", List.of("M.2 NVMe", "PCIe 4.0", "7400MB/s"), Map.of(), 46900, 6, 2, 60, true, "PENDING", sachini, null));

        p.put("p20", saveProduct("PSU-COR-RM750E", "Corsair RM750e 750W 80+ Gold", "Corsair RM750e", "PSUs", List.of("750W", "80+ Gold", "Modular"), Map.of("watt", 750), 36500, 6, 2, 84, true, "APPROVED", ruwan, ruwan));
        p.put("p21", saveProduct("PSU-CM-MWE550", "Cooler Master MWE 550 Bronze V2", "CM MWE 550W", "PSUs", List.of("550W", "80+ Bronze", "Non-modular"), Map.of("watt", 550), 17500, 2, 3, 36, true, "APPROVED", ruwan, ruwan));

        p.put("p27", saveProduct("CAS-NZX-H5F", "NZXT H5 Flow ATX Mid-Tower Case", "NZXT H5 Flow ATX", "Cases", List.of("ATX", "Tempered Glass", "Airflow"), Map.of("maxFormFactor", "ATX"), 32500, 5, 2, 24, false, "APPROVED", ruwan, ruwan));
        p.put("p28", saveProduct("CAS-CM-Q300L", "Cooler Master MasterBox Q300L mATX", "CM Q300L mATX", "Cases", List.of("mATX", "Compact", "Magnetic Dust"), Map.of("maxFormFactor", "mATX"), 18900, 4, 2, 24, false, "APPROVED", ruwan, ruwan));

        p.put("p22", saveProduct("SP-ARC-MX4", "Arctic MX-4 Thermal Paste 4g", "Arctic MX-4", "Spare Parts", List.of("4g", "8.5 W/mK"), Map.of(), 2450, 46, 10, 0, false, "APPROVED", ruwan, ruwan));
        p.put("p23", saveProduct("SP-CAB-SATA", "SATA III Data Cable (50cm)", "SATA III Cable", "Spare Parts", List.of("6Gb/s", "Locking clip"), Map.of(), 450, 120, 30, 0, false, "APPROVED", ruwan, ruwan));
        p.put("p24", saveProduct("SP-BAT-2032", "CR2032 CMOS Battery", "CR2032 Battery", "Spare Parts", List.of("3V", "Lithium"), Map.of(), 250, 3, 20, 0, false, "APPROVED", ruwan, ruwan));
        p.put("p25", saveProduct("SP-DEL-65W", "Dell 65W Laptop Charger (4.5mm)", "Dell 65W Charger", "Spare Parts", List.of("65W", "19.5V", "4.5mm pin"), Map.of(), 6500, 9, 4, 6, true, "APPROVED", ruwan, ruwan));
        p.put("p26", saveProduct("SP-HP-KB15", "HP 15-bw Laptop Keyboard", "HP 15 Keyboard", "Spare Parts", List.of("US layout", "15.6\""), Map.of(), 5800, 4, 3, 3, false, "APPROVED", ruwan, ruwan));

        // Customers
        LocalDate today = LocalDate.now();
        Customer c1 = saveCustomer("Dilshan Fernando", "077 123 4567", "dilshan.f@gmail.com", "Nugegoda", today.minusMonths(26));
        Customer c2 = saveCustomer("Tharushi Wickramasinghe", "071 556 8890", "tharushi.w@gmail.com", "Kandy", today.minusMonths(18));
        Customer c3 = saveCustomer("Malith Gunasekara", "076 334 2211", "malith.g@outlook.com", "Kegalle", today.minusDays(5));
        Customer c4 = saveCustomer("Ishara Perera", "070 228 7716", "ishara.p@gmail.com", "Maharagama", today.minusMonths(37));
        Customer c5 = saveCustomer("Nimesha Dissanayake", "075 901 4432", "nimesha.d@gmail.com", "Gampaha", today.minusMonths(14));
        Customer c6 = saveCustomer("Kavindu Jayawardena", "078 412 6650", "kavindu.j@gmail.com", "Colombo 06", today);

        // Historical & Recent 7-Day Bills (populates charts, warranties, top spares, and recent staff bills!)
        seedBill(1019, today.minusDays(6), c1, sachini, "CARD", List.of(
                new SeedLine(p.get("p3"), 1, List.of("9HK4527T00318")),
                new SeedLine(p.get("p7"), 1, List.of("SN23BA0E117742")),
                new SeedLine(p.get("p10"), 1, List.of("KF560C36BBEK2-0931")),
                new SeedLine(p.get("p23"), 8, List.of())
        ));
        seedBill(1024, today.minusDays(5), c2, kasun, "CASH", List.of(
                new SeedLine(p.get("p2"), 2, List.of("U3HN1182A0401", "U3HN1182A0402")),
                new SeedLine(p.get("p6"), 2, List.of("MS7D96-240911", "MS7D96-240912")),
                new SeedLine(p.get("p24"), 15, List.of())
        ));
        seedBill(1028, today.minusDays(4), c5, sachini, "TRANSFER", List.of(
                new SeedLine(p.get("p1"), 1, List.of("X3B4N128810")),
                new SeedLine(p.get("p5"), 1, List.of("R7N0CX120088")),
                new SeedLine(p.get("p15"), 1, List.of("SAP78XT-99104")),
                new SeedLine(p.get("p22"), 6, List.of())
        ));
        seedBill(1031, today.minusDays(3), c3, kasun, "TRANSFER", List.of(
                new SeedLine(p.get("p13"), 1, List.of("602-V516-120SB2311")),
                new SeedLine(p.get("p20"), 1, List.of("2347R4890215")),
                new SeedLine(p.get("p25"), 3, List.of("DL65-CN0K2T-5501", "DL65-CN0K2T-5502", "DL65-CN0K2T-5503"))
        ));
        seedBill(1035, today.minusDays(2), c1, sachini, "CARD", List.of(
                new SeedLine(p.get("p4"), 1, List.of("AMD78X3D-88121")),
                new SeedLine(p.get("p7"), 1, List.of("SN23BA0E118910")),
                new SeedLine(p.get("p11"), 1, List.of("GSK32D5-44102")),
                new SeedLine(p.get("p22"), 8, List.of()),
                new SeedLine(p.get("p23"), 12, List.of())
        ));
        seedBill(1038, today.minusDays(1), c5, kasun, "CASH", List.of(
                new SeedLine(p.get("p13"), 2, List.of("602-V516-120SB2410", "602-V516-120SB2411")),
                new SeedLine(p.get("p16"), 2, List.of("S6Z2NJ0W418011", "S6Z2NJ0W418012")),
                new SeedLine(p.get("p24"), 20, List.of()),
                new SeedLine(p.get("p26"), 2, List.of())
        ));
        // Expired warranty sample (purchased 37 months ago -> 36-month warranty expired!)
        seedBill(702, today.minusMonths(37), c4, ruwan, "CASH", List.of(
                new SeedLine(p.get("p2"), 1, List.of("U3HN1182A0217")),
                new SeedLine(p.get("p18"), 1, List.of("ZFL3V8RK"))
        ));
        // Today's live counter bills
        seedBill(1040, today, c6, kasun, "CARD", List.of(
                new SeedLine(p.get("p16"), 2, List.of("S6Z2NJ0W418823", "S6Z2NJ0W418851")),
                new SeedLine(p.get("p22"), 4, List.of())
        ));
        seedBill(1041, today, c3, sachini, "CASH", List.of(
                new SeedLine(p.get("p1"), 1, List.of("X3B4N129901")),
                new SeedLine(p.get("p5"), 1, List.of("R7N0CX124501")),
                new SeedLine(p.get("p10"), 1, List.of("KF560C36BBEK2-1190")),
                new SeedLine(p.get("p20"), 1, List.of("2347R4890501"))
        ));
        seedBill(1042, today, c2, kasun, "TRANSFER", List.of(
                new SeedLine(p.get("p13"), 1, List.of("602-V516-120SB2991")),
                new SeedLine(p.get("p17"), 2, List.of("22416E809111", "22416E809112")),
                new SeedLine(p.get("p25"), 2, List.of("DL65-CN0K2T-5482", "DL65-CN0K2T-5483"))
        ));

        // Pending Discount Requests
        seedDiscount("#1043", "Gaming Build", "Nimesha Dissanayake", 486400, 8, "Full build (i5-14400F + RTX 4060 + B760M). Repeat customer, matching Unity Plaza competitor quote.", sachini);
        seedDiscount("#1044", "Office PC bulk (x4)", "Senuri Holdings (Pvt) Ltd", 612000, 5, "Four office desktops for a Kurunegala accounting firm.", kasun);

        // Reorder Recommendations
        seedReorder(p.get("p24"), 100, "HIGH", "Unity Plaza Distributors", "Almost out. Customers ask for these daily for laptop and desktop CMOS swaps.", "SUBMITTED", kasun);
        seedReorder(p.get("p4"), 5, "MEDIUM", "Lanka Tech Imports (Pvt) Ltd", "Two gaming build quotes pending for next week.", "ORDERED", sachini);

        // Damage / RMA Logs
        seedDamage(p.get("p13"), "602-V516-120SB2207", "Fan rattle on arrival, artifacting under load", "Lanka Tech Imports (Pvt) Ltd", "RMA-2026-0101", "RMA_PENDING", kasun);
        seedDamage(p.get("p17"), "22416E809931", "Not detected in BIOS (DOA)", "Metro Components", "RMA-2026-0094", "REPLACED", sachini);
        seedDamage(p.get("p25"), "DL65-CN0K2T-5611", "Cable sheath split near connector", "Unity Plaza Distributors", null, "NOT_RAISED", kasun);

        // Business Notes
        seedNote(ruwan, "ANNOUNCEMENT", "Lanka Tech Imports delivery (RTX 4070 Super x5, RM750e x10) arrives Monday 10 AM. Keep the back bench clear for unboxing and serial logging.", true, LocalDateTime.now().minusHours(4));
        seedNote(kasun, "CUSTOMER_REQUEST", "Mr. Ranasinghe (077 889 1204) wants a call when the Ryzen 7 7800X3D is back in stock. Quoted LKR 142,000.", false, LocalDateTime.now().minusHours(2));
        seedNote(sachini, "SHIFT_NOTE", "Morning shift: 14 bills, cash drawer balanced at LKR 186,400. Card machine needed one restart around 10:30.", false, LocalDateTime.now().minusMinutes(50));
        seedNote(ruwan, "REMINDER", "Poya day coming up next week. Shop closed — place notice on the Unity Plaza front glass by Monday evening.", false, LocalDateTime.now().minusDays(1));

        // Automated Email Alert Logs
        seedAlert(p.get("p24"), 3, "ruwan@techcore.lk", LocalDateTime.now().minusHours(3));
        seedAlert(p.get("p8"), 1, "ruwan@techcore.lk", LocalDateTime.now().minusHours(3));
        seedAlert(p.get("p4"), 2, "ruwan@techcore.lk", LocalDateTime.now().minusDays(1));
        seedAlert(p.get("p21"), 2, "ruwan@techcore.lk", LocalDateTime.now().minusDays(1));
        seedAlert(p.get("p15"), 2, "ruwan@techcore.lk", LocalDateTime.now().minusDays(2));
    }

    private record SeedLine(Product product, int qty, List<String> serials) {}

    private User saveUser(String name, String email, String pw, String role, boolean owner, boolean active, LocalDateTime last) {
        User u = new User();
        u.setFullName(name);
        u.setEmail(email);
        u.setPasswordHash(pw);
        u.setRole(role);
        u.setOwner(owner);
        u.setActive(active);
        u.setLastActiveAt(last);
        return userRepo.save(u);
    }

    private Product saveProduct(String sku, String name, String shortName, String cat, List<String> specs,
                                Map<String, Object> compat, double price, int stock, int reorder, int warranty,
                                boolean serial, String status, User submittedBy, User approvedBy) {
        Product p = new Product();
        p.setSku(sku);
        p.setName(name);
        p.setShortName(shortName);
        p.setCategory(cat);
        p.setSpecsJson(mapper.toJson(specs));
        p.setCompatJson(mapper.toJson(compat));
        p.setUnitPrice(BigDecimal.valueOf(price).setScale(2, RoundingMode.HALF_UP));
        p.setCostPrice(BigDecimal.valueOf(price * 0.85).setScale(2, RoundingMode.HALF_UP));
        p.setStock(stock);
        p.setReorderLevel(reorder);
        p.setWarrantyMonths(warranty);
        p.setSerialTracked(serial);
        p.setStatus(status);
        p.setSubmittedBy(submittedBy);
        p.setApprovedBy(approvedBy);
        return productRepo.save(p);
    }

    private Customer saveCustomer(String name, String phone, String email, String city, LocalDate since) {
        Customer c = new Customer();
        c.setName(name);
        c.setPhone(phone);
        c.setEmail(email);
        c.setCity(city);
        c.setCustomerSince(since);
        return customerRepo.save(c);
    }

    private void seedBill(int billNo, LocalDate date, Customer c, User cashier, String pay, List<SeedLine> lines) {
        Bill b = new Bill();
        b.setBillNumber(billNo);
        b.setInvoiceNumber(String.format("INV-%d-%05d", date.getYear(), billNo));
        b.setCounterNo(1);
        b.setCustomer(c);
        b.setCashier(cashier);
        b.setPaymentMethod(pay);
        b.setBillDate(date);
        b.setCreatedAt(date.atTime(14, 15));

        BigDecimal sub = BigDecimal.ZERO;
        for (SeedLine sl : lines) {
            BillItem bi = new BillItem();
            bi.setBill(b);
            bi.setProduct(sl.product());
            bi.setSkuSnapshot(sl.product().getSku());
            bi.setNameSnapshot(sl.product().getName());
            bi.setQty(sl.qty());
            bi.setUnitPrice(sl.product().getUnitPrice());
            bi.setWarrantyMonths(sl.product().getWarrantyMonths());
            for (String sn : sl.serials()) {
                SoldSerial s = new SoldSerial();
                s.setBillItem(bi);
                s.setProduct(sl.product());
                s.setCustomer(c);
                s.setSerialNumber(sn);
                s.setWarrantyStart(date);
                s.setWarrantyEnd(date.plusMonths(sl.product().getWarrantyMonths()));
                bi.getSerials().add(s);
            }
            b.getItems().add(bi);
            sub = sub.add(sl.product().getUnitPrice().multiply(BigDecimal.valueOf(sl.qty())));
        }
        BigDecimal vat = sub.multiply(new BigDecimal("0.18")).setScale(2, RoundingMode.HALF_UP);
        b.setSubtotal(sub.setScale(2, RoundingMode.HALF_UP));
        b.setDiscountPct(BigDecimal.ZERO);
        b.setDiscountAmount(BigDecimal.ZERO);
        b.setVatAmount(vat);
        b.setTotalAmount(sub.add(vat).setScale(2, RoundingMode.HALF_UP));
        billRepo.save(b);
    }

    private void seedDiscount(String ref, String label, String cust, double base, double pct, String reason, User reqBy) {
        DiscountRequest dr = new DiscountRequest();
        dr.setBillRef(ref);
        dr.setLabel(label);
        dr.setCustomerName(cust);
        dr.setBillSubtotal(BigDecimal.valueOf(base).setScale(2, RoundingMode.HALF_UP));
        dr.setDiscountPct(BigDecimal.valueOf(pct));
        dr.setDiscountAmount(BigDecimal.valueOf(base * pct / 100.0).setScale(2, RoundingMode.HALF_UP));
        dr.setReason(reason);
        dr.setStatus("PENDING");
        dr.setRequestedBy(reqBy);
        discountRepo.save(dr);
    }

    private void seedReorder(Product prod, int qty, String priority, String supplier, String note, String status, User by) {
        ReorderRecommendation r = new ReorderRecommendation();
        r.setProduct(prod);
        r.setRecommendedQty(qty);
        r.setPriority(priority);
        r.setSupplierName(supplier);
        r.setNote(note);
        r.setStatus(status);
        r.setRequestedBy(by);
        reorderRepo.save(r);
    }

    private void seedDamage(Product prod, String sn, String reason, String supplier, String rma, String status, User by) {
        DamageReport d = new DamageReport();
        d.setProduct(prod);
        d.setSerialNumber(sn);
        d.setReason(reason);
        d.setSupplierName(supplier);
        d.setRmaNumber(rma);
        d.setStatus(status);
        d.setLoggedBy(by);
        damageRepo.save(d);
    }

    private void seedNote(User author, String type, String body, boolean pinned, LocalDateTime at) {
        BusinessNote n = new BusinessNote();
        n.setAuthor(author);
        n.setNoteType(type);
        n.setBody(body);
        n.setPinned(pinned);
        n.setCreatedAt(at);
        noteRepo.save(n);
    }

    private void seedAlert(Product prod, int stock, String to, LocalDateTime at) {
        EmailAlertLog a = new EmailAlertLog();
        a.setProduct(prod);
        a.setStockSnapshot(stock);
        a.setRecipientEmail(to);
        a.setAlertType("LOW_STOCK");
        a.setSubject("Low stock alert: " + prod.getShortName() + " (" + stock + " left)");
        a.setDeliveryStatus("DELIVERED");
        a.setSentAt(at);
        alertRepo.save(a);
    }
}
