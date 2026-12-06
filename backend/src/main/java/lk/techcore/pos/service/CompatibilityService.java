package lk.techcore.pos.service;

import lk.techcore.pos.dto.Dtos.CompatCheckResponse;
import lk.techcore.pos.dto.Dtos.CompatIssue;
import lk.techcore.pos.entity.Product;
import lk.techcore.pos.repository.ProductRepository;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class CompatibilityService {

    private final ProductRepository productRepository;
    private final DtoMapper mapper;

    public CompatibilityService(ProductRepository productRepository, DtoMapper mapper) {
        this.productRepository = productRepository;
        this.mapper = mapper;
    }

    public CompatCheckResponse evaluate(List<Long> productIds) {
        List<Product> allApproved = productRepository.findByStatusOrderByIdAsc("APPROVED");
        Map<Long, Product> map = new HashMap<>();
        for (Product p : allApproved) map.put(p.getId(), p);

        List<Product> selected = productIds.stream()
                .map(map::get)
                .filter(Objects::nonNull)
                .toList();

        return evaluateProducts(selected, allApproved);
    }

    public CompatCheckResponse evaluateProducts(List<Product> selected, List<Product> catalog) {
        List<Product> boards = selected.stream().filter(p -> "Motherboards".equalsIgnoreCase(p.getCategory())).toList();
        List<Product> cpus = selected.stream().filter(p -> "CPUs".equalsIgnoreCase(p.getCategory())).toList();
        List<Product> rams = selected.stream().filter(p -> "RAM".equalsIgnoreCase(p.getCategory())).toList();
        List<Product> gpus = selected.stream().filter(p -> "GPUs".equalsIgnoreCase(p.getCategory())).toList();
        List<Product> psus = selected.stream().filter(p -> "PSUs".equalsIgnoreCase(p.getCategory())).toList();
        List<Product> cases = selected.stream().filter(p -> "Cases".equalsIgnoreCase(p.getCategory())).toList();

        Product mb = boards.isEmpty() ? null : boards.get(0);
        Product cpu = cpus.isEmpty() ? null : cpus.get(0);
        Product gpu = gpus.isEmpty() ? null : gpus.get(0);
        Product psu = psus.isEmpty() ? null : psus.get(0);
        Product pcCase = cases.isEmpty() ? null : cases.get(0);

        List<CompatIssue> issues = new ArrayList<>();

        // 1. CPU <-> Motherboard socket check
        if (mb != null && cpu != null) {
            String mbSocket = str(mapper.parseCompat(mb.getCompatJson()).get("socket"));
            String cpuSocket = str(mapper.parseCompat(cpu.getCompatJson()).get("socket"));
            if (!mbSocket.isEmpty() && !cpuSocket.isEmpty() && !mbSocket.equalsIgnoreCase(cpuSocket)) {
                Product swap = findSwap(catalog, "CPUs", cpu.getId(), c -> mbSocket.equalsIgnoreCase(str(c.get("socket"))));
                issues.add(new CompatIssue(
                        "cpu-socket", cpu.getId(), "CPUs",
                        cpu.getShortName() + " (" + cpuSocket + ") does not fit the " + mb.getShortName() + " (" + mbSocket + ") socket",
                        Map.of("socket", mbSocket),
                        swap != null ? swap.getId() : null,
                        swap != null ? swap.getShortName() : null
                ));
            }
        }

        // 2. Motherboard <-> RAM generation check
        if (mb != null) {
            String mbRam = str(mapper.parseCompat(mb.getCompatJson()).get("ramType"));
            if (!mbRam.isEmpty()) {
                for (Product ram : rams) {
                    String ramType = str(mapper.parseCompat(ram.getCompatJson()).get("ramType"));
                    if (!ramType.isEmpty() && !mbRam.equalsIgnoreCase(ramType)) {
                        Product swap = findSwap(catalog, "RAM", ram.getId(), c -> mbRam.equalsIgnoreCase(str(c.get("ramType"))));
                        issues.add(new CompatIssue(
                                "ram-" + ram.getId(), ram.getId(), "RAM",
                                ram.getShortName() + " (" + ramType + ") is incompatible with " + mb.getShortName() + " (" + mbRam + ") Motherboard",
                                Map.of("ramType", mbRam),
                                swap != null ? swap.getId() : null,
                                swap != null ? swap.getShortName() : null
                        ));
                    }
                }
            }
        }

        // 3. Motherboard <-> Case Form Factor check
        if (mb != null && pcCase != null) {
            String mbFf = str(mapper.parseCompat(mb.getCompatJson()).get("formFactor"));
            String caseMaxFf = str(mapper.parseCompat(pcCase.getCompatJson()).get("maxFormFactor"));
            if (!mbFf.isEmpty() && !caseMaxFf.isEmpty() && formFactorRank(mbFf) > formFactorRank(caseMaxFf)) {
                Product swap = findSwap(catalog, "Cases", pcCase.getId(),
                        c -> formFactorRank(str(c.get("maxFormFactor"))) >= formFactorRank(mbFf));
                issues.add(new CompatIssue(
                        "form-factor", pcCase.getId(), "Cases",
                        mb.getShortName() + " (" + mbFf + ") will not fit inside " + pcCase.getShortName() + " (max " + caseMaxFf + ")",
                        Map.of("maxFormFactor", mbFf),
                        swap != null ? swap.getId() : null,
                        swap != null ? swap.getShortName() : null
                ));
            }
        }

        // 4. PSU Wattage headroom check
        if (psu != null && (cpu != null || gpu != null)) {
            int cpuTdp = cpu != null ? num(mapper.parseCompat(cpu.getCompatJson()).get("tdp")) : 0;
            int gpuTdp = gpu != null ? num(mapper.parseCompat(gpu.getCompatJson()).get("tdp")) : 0;
            int peak = cpuTdp + gpuTdp + 75;
            int recommended = (int) (Math.ceil((peak * 1.25) / 50.0) * 50);
            int psuWatt = num(mapper.parseCompat(psu.getCompatJson()).get("watt"));
            if (psuWatt > 0 && psuWatt < recommended) {
                Product swap = findSwap(catalog, "PSUs", psu.getId(), c -> num(c.get("watt")) >= recommended);
                issues.add(new CompatIssue(
                        "psu-watt", psu.getId(), "PSUs",
                        psu.getShortName() + " (" + psuWatt + "W) is underpowered. Build peaks near " + peak + "W — fit " + recommended + "W or higher",
                        Map.of("watt", recommended),
                        swap != null ? swap.getId() : null,
                        swap != null ? swap.getShortName() : null
                ));
            }
        }

        int checked = (mb != null ? 1 : 0) + (cpu != null ? 1 : 0) + (gpu != null ? 1 : 0)
                + (psu != null ? 1 : 0) + (pcCase != null ? 1 : 0) + rams.size();

        return new CompatCheckResponse(issues.isEmpty(), checked, issues);
    }

    private Product findSwap(List<Product> catalog, String category, Long excludeId, java.util.function.Predicate<Map<String, Object>> pred) {
        return catalog.stream()
                .filter(p -> "APPROVED".equals(p.getStatus()) && category.equalsIgnoreCase(p.getCategory()))
                .filter(p -> p.getStock() > 0 && !p.getId().equals(excludeId))
                .filter(p -> {
                    Map<String, Object> c = mapper.parseCompat(p.getCompatJson());
                    String rt = str(c.get("ramType"));
                    if (rt.contains("SO-DIMM")) return false;
                    return pred.test(c);
                })
                .min(Comparator.comparing(Product::getUnitPrice))
                .orElse(null);
    }

    private int formFactorRank(String ff) {
        if ("ATX".equalsIgnoreCase(ff)) return 3;
        if ("mATX".equalsIgnoreCase(ff) || "Micro-ATX".equalsIgnoreCase(ff)) return 2;
        if ("ITX".equalsIgnoreCase(ff) || "Mini-ITX".equalsIgnoreCase(ff)) return 1;
        return 0;
    }

    private String str(Object o) { return o == null ? "" : o.toString().trim(); }

    private int num(Object o) {
        if (o instanceof Number n) return n.intValue();
        try { return o == null ? 0 : Integer.parseInt(o.toString().trim()); }
        catch (Exception e) { return 0; }
    }
}
