package lk.techcore.pos.repository;

import lk.techcore.pos.entity.DiscountRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DiscountRequestRepository extends JpaRepository<DiscountRequest, Long> {
    List<DiscountRequest> findAllByOrderByCreatedAtDesc();
    List<DiscountRequest> findByStatusOrderByCreatedAtDesc(String status);
    List<DiscountRequest> findByRequestedByIdOrderByCreatedAtDesc(Long userId);
    long countByStatus(String status);
}
