package uk.ac.ebi.biostudies.submissiontool.controllers;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/biostudies/submissions/ncbi")
public class NcbiTaxonomyController {

  private final WebClient webClient;

  public NcbiTaxonomyController(WebClient.Builder builder) {
    this.webClient = builder.baseUrl("https://www.ncbi.nlm.nih.gov").build();
  }

  @GetMapping("/taxon-suggest/{query}")
  public Mono<Map<String, Object>> suggest(
      @PathVariable("query") String query,
      @RequestParam(name = "tax_rank_filter", required = false) String rankFilter,
      @RequestParam(name = "taxon_resource_filter", required = false) String resourceFilter,
      @RequestParam(name = "exact_match", required = false) Boolean exactMatch) {
    Map<String, Object> filters = new LinkedHashMap<>();
    if (rankFilter != null) filters.put("tax_rank_filter", rankFilter);
    if (resourceFilter != null) filters.put("taxon_resource_filter", resourceFilter);
    if (exactMatch != null) filters.put("exact_match", exactMatch);

    return webClient.get()
        .uri(uriBuilder -> {
          uriBuilder.path("/datasets/api/datasets/v2/taxonomy/taxon_suggest/{query}");
          filters.forEach((name, value) -> uriBuilder.queryParam(name, "{" + name + "}"));
          Map<String, Object> variables = new LinkedHashMap<>(filters);
          variables.put("query", query);
          return uriBuilder.build(variables);
        })
        .accept(MediaType.APPLICATION_JSON)
        .retrieve()
        .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {});
  }
}
