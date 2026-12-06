package lk.techcore.pos;

import com.fasterxml.jackson.databind.ObjectMapper;
import lk.techcore.pos.dto.Dtos.CompatCheckResponse;
import lk.techcore.pos.entity.Product;
import lk.techcore.pos.service.CompatibilityService;
import lk.techcore.pos.service.DtoMapper;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class CompatibilityServiceTest {

    private final DtoMapper mapper = new DtoMapper(new ObjectMapper(), null, null);
    private final CompatibilityService service = new CompatibilityService(null, mapper);

    private Product mk(long id, String cat, String name, String compatJson, double price) {
        Product p = new Product();
        p.setId(id);
        p.setCategory(cat);
        p.setShortName(name);
        p.setName(name);
        p.setCompatJson(compatJson);
        p.setUnitPrice(BigDecimal.valueOf(price));
        p.setStock(5);
        p.setStatus("APPROVED");
        return p;
    }

    @Test
    void detectsSocketRamFormFactorAndPsuMismatches() {
        Product cpu = mk(1, "CPUs", "Ryzen 5 7600", "{\"socket\":\"AM5\",\"tdp\":253}", 64900);
        Product mb = mk(2, "Motherboards", "ASUS Z790", "{\"socket\":\"LGA1700\",\"ramType\":\"DDR5\",\"formFactor\":\"ATX\"}", 158000);
        Product ramDdr4 = mk(3, "RAM", "Corsair 16GB DDR4", "{\"ramType\":\"DDR4\"}", 13900);
        Product ramDdr5 = mk(4, "RAM", "Kingston 32GB DDR5", "{\"ramType\":\"DDR5\"}", 36500);
        Product smallCase = mk(5, "Cases", "CM Q300L mATX", "{\"maxFormFactor\":\"mATX\"}", 18900);
        Product gpu = mk(6, "GPUs", "RX 7800 XT", "{\"tdp\":263}", 189000);
        Product weakPsu = mk(7, "PSUs", "CM 550W", "{\"watt\":550}", 17500);
        Product strongPsu = mk(8, "PSUs", "Corsair 750W", "{\"watt\":750}", 36500);

        List<Product> catalog = List.of(cpu, mb, ramDdr4, ramDdr5, smallCase, gpu, weakPsu, strongPsu);
        CompatCheckResponse resp = service.evaluateProducts(List.of(cpu, mb, ramDdr4, smallCase, gpu, weakPsu), catalog);

        assertFalse(resp.compatible());
        assertEquals(4, resp.issues().size());
        assertTrue(resp.issues().stream().anyMatch(i -> i.key().equals("cpu-socket")));
        assertTrue(resp.issues().stream().anyMatch(i -> i.key().startsWith("ram-")));
        assertTrue(resp.issues().stream().anyMatch(i -> i.key().equals("form-factor")));
        assertTrue(resp.issues().stream().anyMatch(i -> i.key().equals("psu-watt")));
    }

    @Test
    void passesWhenAllPartsAreCompatible() {
        Product cpu = mk(1, "CPUs", "Intel i7-14700K", "{\"socket\":\"LGA1700\",\"tdp\":253}", 128500);
        Product mb = mk(2, "Motherboards", "ASUS Z790", "{\"socket\":\"LGA1700\",\"ramType\":\"DDR5\",\"formFactor\":\"ATX\"}", 158000);
        Product ramDdr5 = mk(4, "RAM", "Kingston 32GB DDR5", "{\"ramType\":\"DDR5\"}", 36500);
        Product atxCase = mk(5, "Cases", "NZXT H5 Flow", "{\"maxFormFactor\":\"ATX\"}", 32500);
        Product strongPsu = mk(8, "PSUs", "Corsair 750W", "{\"watt\":750}", 36500);

        CompatCheckResponse resp = service.evaluateProducts(List.of(cpu, mb, ramDdr5, atxCase, strongPsu), List.of(cpu, mb, ramDdr5, atxCase, strongPsu));
        assertTrue(resp.compatible());
        assertEquals(0, resp.issues().size());
        assertEquals(5, resp.checkedCount());
    }
}
