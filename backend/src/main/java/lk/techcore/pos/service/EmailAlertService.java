package lk.techcore.pos.service;

import lk.techcore.pos.entity.EmailAlertLog;
import lk.techcore.pos.entity.Product;
import lk.techcore.pos.repository.EmailAlertLogRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class EmailAlertService {
    private static final Logger log = LoggerFactory.getLogger(EmailAlertService.class);

    private final EmailAlertLogRepository alertRepo;
    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${techcore.owner-email:ruwan@techcore.lk}")
    private String ownerEmail;

    @Value("${techcore.mail-enabled:false}")
    private boolean mailEnabled;

    public EmailAlertService(EmailAlertLogRepository alertRepo, ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.alertRepo = alertRepo;
        this.mailSenderProvider = mailSenderProvider;
    }

    @Async
    public void sendLowStockAlert(Product product) {
        String subject = "Low stock alert: " + product.getShortName() + " (" + product.getStock() + " left)";
        String body = String.format(
                "TechCore Automated Stock Monitor\n\nProduct: %s (%s)\nCurrent Stock: %d\nReorder Level: %d\n\nPlease review and raise a supplier PO in TechCore Admin Portal.",
                product.getName(), product.getSku(), product.getStock(), product.getReorderLevel()
        );
        dispatchAndLog(ownerEmail, subject, body, "LOW_STOCK", product, product.getStock());
    }

    public EmailAlertLog sendBatchReorderAlert(List<Product> lowStockItems, String recipient) {
        String target = (recipient != null && !recipient.isBlank()) ? recipient : ownerEmail;
        String subject = "Batch Reorder Summary: " + lowStockItems.size() + " low-stock items";
        StringBuilder sb = new StringBuilder("TechCore Low-Stock Batch Reorder Summary:\n\n");
        for (Product p : lowStockItems) {
            sb.append(String.format("- %s (%s): %d left (reorder at %d)\n", p.getName(), p.getSku(), p.getStock(), p.getReorderLevel()));
        }
        return dispatchAndLog(target, subject, sb.toString(), "BATCH_REORDER",
                lowStockItems.isEmpty() ? null : lowStockItems.get(0), lowStockItems.size());
    }

    public EmailAlertLog dispatchAndLog(String to, String subject, String body, String alertType, Product product, Integer snapshot) {
        String status = "DELIVERED";
        if (mailEnabled) {
            JavaMailSender sender = mailSenderProvider.getIfAvailable();
            if (sender != null) {
                try {
                    SimpleMailMessage msg = new SimpleMailMessage();
                    msg.setTo(to);
                    msg.setSubject(subject);
                    msg.setText(body);
                    sender.send(msg);
                } catch (Exception ex) {
                    log.warn("SMTP send failed (logged for audit): {}", ex.getMessage());
                    status = "QUEUED";
                }
            }
        }
        EmailAlertLog entry = new EmailAlertLog();
        entry.setRecipientEmail(to);
        entry.setSubject(subject);
        entry.setAlertType(alertType);
        entry.setProduct(product);
        entry.setStockSnapshot(snapshot);
        entry.setDeliveryStatus(status);
        entry.setSentAt(LocalDateTime.now());
        return alertRepo.save(entry);
    }
}
