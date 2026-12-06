package lk.techcore.pos.repository;

import lk.techcore.pos.entity.EmailAlertLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EmailAlertLogRepository extends JpaRepository<EmailAlertLog, Long> {
    List<EmailAlertLog> findTop50ByOrderBySentAtDesc();
}
