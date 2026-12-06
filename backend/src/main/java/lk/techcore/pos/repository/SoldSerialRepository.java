package lk.techcore.pos.repository;

import lk.techcore.pos.entity.SoldSerial;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SoldSerialRepository extends JpaRepository<SoldSerial, Long> {
    Optional<SoldSerial> findBySerialNumberIgnoreCase(String serialNumber);
    boolean existsBySerialNumberIgnoreCase(String serialNumber);
    List<SoldSerial> findBySerialNumberContainingIgnoreCase(String q);
    List<SoldSerial> findByCustomerIdOrderByWarrantyEndDesc(Long customerId);
}
