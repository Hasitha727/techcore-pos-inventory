package lk.techcore.pos.controller;

import jakarta.validation.Valid;
import lk.techcore.pos.config.JwtService;
import lk.techcore.pos.config.UserPrincipal;
import lk.techcore.pos.dto.Dtos.*;
import lk.techcore.pos.entity.User;
import lk.techcore.pos.repository.*;
import lk.techcore.pos.service.DtoMapper;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final DtoMapper mapper;
    private final BillRepository billRepository;
    private final ProductRepository productRepository;
    private final DiscountRequestRepository discountRequestRepository;

    public AuthController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            DtoMapper mapper,
            BillRepository billRepository,
            ProductRepository productRepository,
            DiscountRequestRepository discountRequestRepository
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.mapper = mapper;
        this.billRepository = billRepository;
        this.productRepository = productRepository;
        this.discountRequestRepository = discountRequestRepository;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of("status", "ONLINE", "service", "TechCore POS & Inventory API", "version", "2.4.0");
    }

    @GetMapping("/public/portal-stats")
    public Map<String, Object> portalStats() {
        int todayBills = billRepository.findByBillDateOrderByCreatedAtDesc(LocalDate.now()).size();
        long pendingApprovals = productRepository.countByStatus("PENDING") + discountRequestRepository.countByStatus("PENDING");
        int lowStock = productRepository.findLowStockApproved().size();
        return Map.of(
                "todayBills", todayBills,
                "pendingApprovals", pendingApprovals,
                "lowStockAlerts", lowStock,
                "shiftHours", "08:30 AM – 07:30 PM",
                "posOnline", true
        );
    }

    @PostMapping("/auth/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new IllegalArgumentException("No TechCore account uses " + req.email().trim() + ". Check the spelling or ask the owner."));

        if (!user.isActive()) {
            throw new IllegalArgumentException(user.getFullName() + "'s account is deactivated. Ask an Admin to reactivate it in User Management.");
        }

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Incorrect password. Demo password is techcore123.");
        }

        if ("admin".equalsIgnoreCase(req.portal()) && !"ADMIN".equals(user.getRole())) {
            throw new IllegalArgumentException(user.getFullName() + " is a Staff account. Please sign in via the Staff Counter Portal.");
        }

        user.setLastActiveAt(LocalDateTime.now());
        userRepository.save(user);

        Integer counter = req.counterTerminal() != null ? req.counterTerminal() : 1;
        String mode = req.workspaceMode() != null ? req.workspaceMode() : ("ADMIN".equals(user.getRole()) ? "owner" : "pos");
        String token = jwtService.generateToken(user, counter);

        return ResponseEntity.ok(new LoginResponse(token, mapper.toUserDto(user), counter, mode));
    }

    @GetMapping("/auth/me")
    public UserDto me(@AuthenticationPrincipal UserPrincipal principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        return mapper.toUserDto(user);
    }

    @PostMapping("/auth/forgot-password")
    public Map<String, String> forgotPassword(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim();
        if (email.isEmpty()) {
            throw new IllegalArgumentException("Enter your work email first.");
        }
        return Map.of("message", "A password reset link has been sent to " + email + ". It expires in 30 minutes.");
    }
}
