package lk.techcore.pos.repository;

import lk.techcore.pos.entity.DamageReport;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DamageReportRepository extends JpaRepository<DamageReport, Long> {
    List<DamageReport> findAllByOrderByCreatedAtDesc();
    long countByStatusNot(String status);
}
