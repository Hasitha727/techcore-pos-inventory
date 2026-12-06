package lk.techcore.pos.repository;

import lk.techcore.pos.entity.BusinessNote;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BusinessNoteRepository extends JpaRepository<BusinessNote, Long> {
    List<BusinessNote> findAllByOrderByPinnedDescCreatedAtDesc();
}
