package com.example.taxsyncaibackend;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "reconciliation_reports")
public class ReconciliationReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String clientName;
    private String monthYear;
    private int totalInvoices;
    private int exactMatched;
    private int probableMatched;
    private int mismatchedCount;
    private double itcAtRisk;
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getClientName() { return clientName; }
    public void setClientName(String clientName) { this.clientName = clientName; }
    public String getMonthYear() { return monthYear; }
    public void setMonthYear(String monthYear) { this.monthYear = monthYear; }
    public int getTotalInvoices() { return totalInvoices; }
    public void setTotalInvoices(int totalInvoices) { this.totalInvoices = totalInvoices; }
    public int getExactMatched() { return exactMatched; }
    public void setExactMatched(int exactMatched) { this.exactMatched = exactMatched; }
    public int getProbableMatched() { return probableMatched; }
    public void setProbableMatched(int probableMatched) { this.probableMatched = probableMatched; }
    public int getMismatchedCount() { return mismatchedCount; }
    public void setMismatchedCount(int mismatchedCount) { this.mismatchedCount = mismatchedCount; }
    public double getItcAtRisk() { return itcAtRisk; }
    public void setItcAtRisk(double itcAtRisk) { this.itcAtRisk = itcAtRisk; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}

