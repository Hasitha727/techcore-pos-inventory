package lk.techcore.pos.repository;

import lk.techcore.pos.entity.Bill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BillRepository extends JpaRepository<Bill, Long> {
    Optional<Bill> findByBillNumber(Integer billNumber);
    List<Bill> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    List<Bill> findByCashierIdOrderByCreatedAtDesc(Long cashierId);
    List<Bill> findByBillDateOrderByCreatedAtDesc(LocalDate billDate);
    List<Bill> findByBillDateBetweenOrderByBillDateAsc(LocalDate start, LocalDate end);
    List<Bill> findAllByOrderByCreatedAtDesc();

    @Query("SELECT COALESCE(MAX(b.billNumber), 1042) FROM Bill b")
    Integer findMaxBillNumber();
}
