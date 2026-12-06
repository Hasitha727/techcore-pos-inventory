package lk.techcore.pos.service;

import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import lk.techcore.pos.entity.Bill;
import lk.techcore.pos.entity.Product;
import lk.techcore.pos.repository.BillRepository;
import lk.techcore.pos.repository.ProductRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

@Service
public class ReportExportService {

    private final BillRepository billRepository;
    private final ProductRepository productRepository;
    private final EmailAlertService emailAlertService;

    public ReportExportService(BillRepository billRepository, ProductRepository productRepository, EmailAlertService emailAlertService) {
        this.billRepository = billRepository;
        this.productRepository = productRepository;
        this.emailAlertService = emailAlertService;
    }

    public byte[] generateWeeklyCsv() {
        LocalDate end = LocalDate.now();
        LocalDate start = end.minusDays(6);
        List<Bill> bills = billRepository.findByBillDateBetweenOrderByBillDateAsc(start, end);

        StringBuilder sb = new StringBuilder();
        sb.append("InvoiceNumber,BillNo,Date,Cashier,Customer,PaymentMethod,SubtotalLKR,DiscountLKR,Vat18LKR,TotalLKR\n");
        for (Bill b : bills) {
            String cust = b.getCustomer() != null ? b.getCustomer().getName().replace(",", " ") : "Walk-in";
            sb.append(String.format("%s,%d,%s,%s,%s,%s,%s,%s,%s,%s\n",
                    b.getInvoiceNumber(), b.getBillNumber(), b.getBillDate(),
                    b.getCashier().getFullName().replace(",", " "), cust, b.getPaymentMethod(),
                    b.getSubtotal(), b.getDiscountAmount(), b.getVatAmount(), b.getTotalAmount()));
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    public byte[] generateWeeklyPdf() {
        LocalDate end = LocalDate.now();
        LocalDate start = end.minusDays(6);
        List<Bill> bills = billRepository.findByBillDateBetweenOrderByBillDateAsc(start, end);
        List<Product> lowStock = productRepository.findLowStockApproved();

        BigDecimal totalRev = bills.stream().map(Bill::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalDisc = bills.stream().map(Bill::getDiscountAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.A4, 36, 36, 40, 40);
        PdfWriter.getInstance(doc, baos);
        doc.open();

        Font titleFont = new Font(Font.HELVETICA, 18, Font.BOLD, new Color(15, 23, 42));
        Font subFont = new Font(Font.HELVETICA, 10, Font.NORMAL, new Color(100, 116, 139));
        Font secFont = new Font(Font.HELVETICA, 12, Font.BOLD, new Color(37, 99, 235));
        Font headFont = new Font(Font.HELVETICA, 9, Font.BOLD, Color.WHITE);
        Font cellFont = new Font(Font.HELVETICA, 9, Font.NORMAL, new Color(30, 41, 59));

        doc.add(new Paragraph("TechCore Computers — Automated Weekly Executive Report", titleFont));
        doc.add(new Paragraph("No. 44, Unity Plaza, Colombo 04  |  Period: " + start + " to " + end, subFont));
        doc.add(new Paragraph(" "));

        doc.add(new Paragraph("1. Sales Summary", secFont));
        doc.add(new Paragraph(String.format("Total Bills: %d   |   Gross Revenue (incl. VAT): LKR %,.2f   |   Approved Discounts: LKR %,.2f",
                bills.size(), totalRev, totalDisc), cellFont));
        doc.add(new Paragraph(" "));

        PdfPTable table = new PdfPTable(new float[]{2.2f, 1.5f, 2.2f, 1.5f, 2f});
        table.setWidthPercentage(100);
        for (String h : List.of("Invoice", "Date", "Customer", "Payment", "Total (LKR)")) {
            PdfPCell c = new PdfPCell(new Phrase(h, headFont));
            c.setBackgroundColor(new Color(15, 23, 42));
            c.setPadding(6);
            table.addCell(c);
        }
        for (Bill b : bills) {
            table.addCell(cell(b.getInvoiceNumber(), cellFont));
            table.addCell(cell(b.getBillDate().toString(), cellFont));
            table.addCell(cell(b.getCustomer() != null ? b.getCustomer().getName() : "Walk-in", cellFont));
            table.addCell(cell(b.getPaymentMethod(), cellFont));
            table.addCell(cell(String.format("%,.2f", b.getTotalAmount()), cellFont));
        }
        doc.add(table);
        doc.add(new Paragraph(" "));

        doc.add(new Paragraph("2. Low-Stock Restock Alerts (" + lowStock.size() + " SKUs)", secFont));
        PdfPTable lsTable = new PdfPTable(new float[]{2f, 4f, 1.2f, 1.5f});
        lsTable.setWidthPercentage(100);
        lsTable.setSpacingBefore(6);
        for (String h : List.of("SKU", "Product", "Stock", "Reorder At")) {
            PdfPCell c = new PdfPCell(new Phrase(h, headFont));
            c.setBackgroundColor(new Color(220, 38, 38));
            c.setPadding(6);
            lsTable.addCell(c);
        }
        for (Product p : lowStock) {
            lsTable.addCell(cell(p.getSku(), cellFont));
            lsTable.addCell(cell(p.getName(), cellFont));
            lsTable.addCell(cell(String.valueOf(p.getStock()), cellFont));
            lsTable.addCell(cell(String.valueOf(p.getReorderLevel()), cellFont));
        }
        doc.add(lsTable);
        doc.close();
        return baos.toByteArray();
    }

    private PdfPCell cell(String text, Font font) {
        PdfPCell c = new PdfPCell(new Phrase(text, font));
        c.setPadding(5);
        c.setBorderColor(new Color(226, 232, 240));
        return c;
    }

    // Weekly Sunday 23:59 automated digest (as specified in Phase 6 Section 3.4)
    @Scheduled(cron = "0 59 23 * * SUN")
    public void scheduledWeeklyDigest() {
        List<Product> low = productRepository.findLowStockApproved();
        emailAlertService.dispatchAndLog(
                "ruwan@techcore.lk",
                "Weekly Executive Digest (" + LocalDate.now().minusDays(6) + " - " + LocalDate.now() + ")",
                "Automated weekly operational summary compiled. Low stock SKUs: " + low.size(),
                "WEEKLY_DIGEST", null, low.size()
        );
    }
}
