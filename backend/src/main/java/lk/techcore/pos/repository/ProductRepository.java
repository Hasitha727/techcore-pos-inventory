package lk.techcore.pos.repository;

import lk.techcore.pos.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {
    Optional<Product> findBySkuIgnoreCase(String sku);
    boolean existsBySkuIgnoreCase(String sku);
    List<Product> findAllByOrderByIdAsc();
    List<Product> findByStatusOrderByIdAsc(String status);
    long countByStatus(String status);
    @Query("SELECT p FROM Product p WHERE p.status = 'APPROVED' AND p.stock <= p.reorderLevel ORDER BY p.stock ASC")
    List<Product> findLowStockApproved();
}
