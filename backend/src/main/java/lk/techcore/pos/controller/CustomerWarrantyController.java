package lk.techcore.pos.controller;

import jakarta.validation.Valid;
import lk.techcore.pos.dto.Dtos.*;
import lk.techcore.pos.entity.Customer;
import lk.techcore.pos.repository.BillRepository;
import lk.techcore.pos.repository.CustomerRepository;
import lk.techcore.pos.repository.SoldSerialRepository;
import lk.techcore.pos.service.DtoMapper;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api")
public class CustomerWarrantyController {

    private final CustomerRepository customerRepository;
    private final BillRepository billRepository;
    private final SoldSerialRepository soldSerialRepository;
    private final DtoMapper mapper;

    public CustomerWarrantyController(
            CustomerRepository customerRepository,
            BillRepository billRepository,
            SoldSerialRepository soldSerialRepository,
            DtoMapper mapper
    ) {
        this.customerRepository = customerRepository;
        this.billRepository = billRepository;
        this.soldSerialRepository = soldSerialRepository;
        this.mapper = mapper;
    }

    @GetMapping("/customers")
    @Transactional(readOnly = true)
    public List<CustomerSummaryDto> listCustomers(@RequestParam(required = false) String q) {
        String query = q == null ? "" : q.trim().toLowerCase();
        String digits = query.replaceAll("\\D", "");
        return customerRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(c -> query.isEmpty()
                        || c.getName().toLowerCase().contains(query)
                        || (c.getCity() != null && c.getCity().toLowerCase().contains(query))
                        || (!digits.isEmpty() && c.getPhone().replaceAll("\\D", "").contains(digits)))
                .map(mapper::toCustomerSummary)
                .toList();
    }

    @PostMapping("/customers")
    @Transactional
    public CustomerSummaryDto createCustomer(@Valid @RequestBody CreateCustomerRequest req) {
        String digits = req.phone().replaceAll("\\D", "");
        if (digits.matches("^7\\d{8}$")) digits = "0" + digits;
        if (!digits.matches("^0\\d{9}$")) {
            throw new IllegalArgumentException("Enter a valid 10-digit Sri Lankan phone number (e.g. 077 123 4567).");
        }
        String formatted = digits.substring(0, 3) + " " + digits.substring(3, 6) + " " + digits.substring(6);
        if (customerRepository.findByPhone(formatted).isPresent()) {
            throw new IllegalStateException("A customer with phone " + formatted + " already exists.");
        }

        Customer c = new Customer();
        c.setName(req.name().trim());
        c.setPhone(formatted);
        c.setEmail(req.email() != null && !req.email().isBlank() ? req.email().trim() : null);
        c.setCity(req.city() != null && !req.city().isBlank() ? req.city().trim() : "Colombo");
        c.setCustomerSince(LocalDate.now());
        return mapper.toCustomerSummary(customerRepository.save(c));
    }

    @GetMapping("/customers/{id}")
    @Transactional(readOnly = true)
    public CustomerDetailDto getCustomer(@PathVariable Long id) {
        Customer c = customerRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Customer not found"));
        List<WarrantyItemDto> warranties = soldSerialRepository.findByCustomerIdOrderByWarrantyEndDesc(id).stream()
                .map(mapper::toWarrantyDto)
                .toList();
        List<BillDto> bills = billRepository.findByCustomerIdOrderByCreatedAtDesc(id).stream()
                .map(b -> mapper.toBillDto(b, List.of()))
                .toList();
        return new CustomerDetailDto(mapper.toCustomerSummary(c), warranties, bills);
    }

    @GetMapping("/warranty/lookup")
    @Transactional(readOnly = true)
    public List<WarrantyItemDto> lookupWarranty(@RequestParam String serial) {
        if (serial == null || serial.trim().length() < 3) return List.of();
        return soldSerialRepository.findBySerialNumberContainingIgnoreCase(serial.trim()).stream()
                .map(mapper::toWarrantyDto)
                .toList();
    }
}
