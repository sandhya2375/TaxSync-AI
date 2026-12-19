package com.example.taxsyncaibackend;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
@CrossOrigin(origins = "*")
public class ReportController {

    @Autowired
    private ReportRepository reportRepository;

    @PostMapping("/save")
    public ReconciliationReport saveReport(@RequestBody ReconciliationReport report) {
        return reportRepository.save(report);
    }

    @GetMapping("/all")
    public List<ReconciliationReport> getAllReports() {
        return reportRepository.findAll();
    }
}
