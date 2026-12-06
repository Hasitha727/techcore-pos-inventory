package lk.techcore.pos.repository;

import lk.techcore.pos.entity.ReorderRecommendation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ReorderRecommendationRepository extends JpaRepository<ReorderRecommendation, Long> {
    List<ReorderRecommendation> findAllByOrderByCreatedAtDesc();
}
