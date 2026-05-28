export const sourceCatalog = [
  {
    id: "roche-pipeline",
    name: "Roche Pipeline",
    group: "Company Pipeline",
    access: "public",
    type: "page",
    url: "https://www.roche.com/solutions/pipeline",
    focus: ["Pipeline", "Oncology", "Phase change", "Discontinuation"]
  },
  {
    id: "novartis-pipeline",
    name: "Novartis Pipeline",
    group: "Company Pipeline",
    access: "public",
    type: "page",
    url: "https://www.novartis.com/research-development/novartis-pipeline",
    focus: ["Pipeline", "Radioligand", "Immunology"]
  },
  {
    id: "astrazeneca-pipeline",
    name: "AstraZeneca Pipeline",
    group: "Company Pipeline",
    access: "public",
    type: "page",
    url: "https://www.astrazeneca.com/our-therapy-areas/pipeline.html",
    focus: ["Pipeline", "ADC", "Respiratory", "Oncology"]
  },
  {
    id: "clinicaltrials-api",
    name: "ClinicalTrials.gov",
    group: "Clinical Registry",
    access: "public",
    type: "clinicaltrials",
    url: "https://clinicaltrials.gov/api/v2/studies",
    focus: ["Phase 1", "Phase 2", "Phase 3", "China biotech", "Global trial"]
  },
  {
    id: "sec-company-filings",
    name: "SEC EDGAR",
    group: "Regulatory Filing",
    access: "public",
    type: "page",
    url: "https://www.sec.gov/edgar/search/",
    focus: ["20-F", "Annual report", "Upfront", "Milestone", "Royalty"]
  },
  {
    id: "fierce-biotech",
    name: "Fierce Biotech",
    group: "BD News",
    access: "public",
    type: "rss",
    url: "https://www.fiercebiotech.com/rss/xml",
    focus: ["License", "M&A", "Trial fail", "Layoff", "Pipeline kill"]
  },
  {
    id: "endpoints",
    name: "Endpoints News",
    group: "BD News",
    access: "paid",
    type: "manual",
    url: "https://endpts.com/",
    focus: ["Deal analysis", "Rumor", "Executive move", "MNC strategy"]
  },
  {
    id: "biocentury",
    name: "BioCentury",
    group: "Strategy",
    access: "paid",
    type: "manual",
    url: "https://www.biocentury.com/",
    focus: ["Strategy", "BD priority", "Financing", "Market map"]
  },
  {
    id: "evaluate",
    name: "Evaluate Pharma",
    group: "Deal Report",
    access: "paid",
    type: "manual",
    url: "https://www.evaluate.com/",
    focus: ["Top deals", "M&A trend", "China out-licensing"]
  },
  {
    id: "google-patents",
    name: "Google Patents",
    group: "Patent",
    access: "public",
    type: "manual",
    url: "https://patents.google.com/",
    focus: ["Antibody sequence", "Formulation", "CMC", "Glycosylation"]
  },
  {
    id: "wipo-patentscope",
    name: "WIPO PATENTSCOPE",
    group: "Patent",
    access: "public",
    type: "manual",
    url: "https://patentscope.wipo.int/",
    focus: ["PCT", "Patent family", "International patent"]
  }
];

export const watchedTracks = [
  "ADC",
  "GLP-1",
  "IO",
  "Cell therapy",
  "Bispecific",
  "Autoimmune",
  "Patent",
  "Regulatory"
];

export const watchedCompanies = [
  "Roche",
  "Novartis",
  "AstraZeneca",
  "Merck",
  "Pfizer",
  "BMS",
  "Sanofi",
  "GSK",
  "J&J",
  "AbbVie"
];
