import { Controller, Get, Param, Query } from '@nestjs/common';
import { RevenueAnalyticsService } from '../services/revenue-analytics.service';
import { CustomerAnalyticsService } from '../services/customer-analytics.service';
import { PipelineAnalyticsService } from '../services/pipeline-analytics.service';
import { FinancialAnalyticsService } from '../services/financial-analytics.service';
import { LeadAnalyticsService } from '../services/lead-analytics.service';
import { PredictiveInsightsService } from '../services/predictive-insights.service';

@Controller('api/analytics/:tenantId')
export class AnalyticsController {
  constructor(
    private revenueAnalytics: RevenueAnalyticsService,
    private customerAnalytics: CustomerAnalyticsService,
    private pipelineAnalytics: PipelineAnalyticsService,
    private financialAnalytics: FinancialAnalyticsService,
    private leadAnalytics: LeadAnalyticsService,
    private predictiveInsights: PredictiveInsightsService,
  ) {}

  // ========== REVENUE ANALYTICS ==========

  @Get('revenue/overview')
  async getRevenueOverview(@Param('tenantId') tenantId: string, @Query('months') months: string = '12') {
    return this.revenueAnalytics.getRevenueOverview(tenantId, parseInt(months));
  }

  @Get('revenue/monthly-trend')
  async getMonthlyRevenueTrend(@Param('tenantId') tenantId: string, @Query('months') months: string = '12') {
    return this.revenueAnalytics.getMonthlyRevenueTrend(tenantId, parseInt(months));
  }

  @Get('revenue/top-customers')
  async getTopCustomers(@Param('tenantId') tenantId: string, @Query('limit') limit: string = '10') {
    return this.revenueAnalytics.getTopCustomersByRevenue(tenantId, parseInt(limit));
  }

  @Get('revenue/by-category')
  async getRevenueByCategory(@Param('tenantId') tenantId: string) {
    return this.revenueAnalytics.getRevenueByProductCategory(tenantId);
  }

  // ========== CUSTOMER ANALYTICS ==========

  @Get('customers/metrics')
  async getCustomerMetrics(@Param('tenantId') tenantId: string) {
    return this.customerAnalytics.getCustomerMetrics(tenantId);
  }

  @Get('customers/segmentation')
  async getSegmentation(@Param('tenantId') tenantId: string) {
    return this.customerAnalytics.getCustomerSegmentation(tenantId);
  }

  @Get('customers/acquisition')
  async getAcquisitionTrend(@Param('tenantId') tenantId: string) {
    return this.customerAnalytics.getCustomerAcquisitionTrend(tenantId);
  }

  @Get('customers/retention')
  async getRetention(@Param('tenantId') tenantId: string) {
    return this.customerAnalytics.getCustomerRetention(tenantId);
  }

  @Get('customers/lifetime-value')
  async getLTV(@Param('tenantId') tenantId: string, @Query('limit') limit: string = '20') {
    return this.customerAnalytics.getCustomerLifetimeValue(tenantId, parseInt(limit));
  }

  // ========== PIPELINE ANALYTICS ==========

  @Get('pipeline/overview')
  async getPipelineOverview(@Param('tenantId') tenantId: string) {
    return this.pipelineAnalytics.getPipelineOverview(tenantId);
  }

  @Get('pipeline/by-stage')
  async getPipelineByStage(@Param('tenantId') tenantId: string) {
    return this.pipelineAnalytics.getPipelineByStage(tenantId);
  }

  @Get('pipeline/conversion')
  async getConversionMetrics(@Param('tenantId') tenantId: string) {
    return this.pipelineAnalytics.getConversionMetrics(tenantId);
  }

  @Get('pipeline/forecast')
  async getSalesForcast(@Param('tenantId') tenantId: string, @Query('months') months: string = '3') {
    return this.pipelineAnalytics.getSalesForcast(tenantId, parseInt(months));
  }

  @Get('pipeline/by-status')
  async getOpportunitiesByStatus(@Param('tenantId') tenantId: string) {
    return this.pipelineAnalytics.getOpportunitiesByStatus(tenantId);
  }

  // ========== FINANCIAL ANALYTICS ==========

  @Get('financial/summary')
  async getFinancialSummary(@Param('tenantId') tenantId: string) {
    return this.financialAnalytics.getFinancialSummary(tenantId);
  }

  @Get('financial/monthly')
  async getMonthlyFinancials(@Param('tenantId') tenantId: string, @Query('months') months: string = '12') {
    return this.financialAnalytics.getMonthlyFinancials(tenantId, parseInt(months));
  }

  @Get('financial/cash-flow')
  async getCashFlow(@Param('tenantId') tenantId: string) {
    return this.financialAnalytics.getCashFlowAnalysis(tenantId);
  }

  @Get('financial/account-balances')
  async getAccountBalances(@Param('tenantId') tenantId: string) {
    return this.financialAnalytics.getAccountBalances(tenantId);
  }

  @Get('financial/ratios')
  async getFinancialRatios(@Param('tenantId') tenantId: string) {
    return this.financialAnalytics.getFinancialRatios(tenantId);
  }

  // ========== LEAD ANALYTICS ==========

  @Get('leads/metrics')
  async getLeadMetrics(@Param('tenantId') tenantId: string) {
    return this.leadAnalytics.getLeadMetrics(tenantId);
  }

  @Get('leads/by-source')
  async getLeadsBySource(@Param('tenantId') tenantId: string) {
    return this.leadAnalytics.getLeadSourceAnalysis(tenantId);
  }

  @Get('leads/quality-distribution')
  async getLeadQuality(@Param('tenantId') tenantId: string) {
    return this.leadAnalytics.getLeadQualityDistribution(tenantId);
  }

  @Get('leads/scoring-trend')
  async getLeadScoringTrend(@Param('tenantId') tenantId: string, @Query('months') months: string = '6') {
    return this.leadAnalytics.getLeadScoringTrend(tenantId, parseInt(months));
  }

  @Get('leads/velocity')
  async getLeadVelocity(@Param('tenantId') tenantId: string) {
    return this.leadAnalytics.getLeadVelocity(tenantId);
  }

  @Get('leads/by-industry')
  async getLeadsByIndustry(@Param('tenantId') tenantId: string) {
    return this.leadAnalytics.getLeadsByIndustry(tenantId);
  }

  // ========== PREDICTIVE INSIGHTS ==========

  @Get('predictive/churn-risk')
  async getChurnRisk(@Param('tenantId') tenantId: string) {
    return this.predictiveInsights.getChurnRiskAnalysis(tenantId);
  }

  @Get('predictive/upsell-opportunities')
  async getUpsellOpportunities(@Param('tenantId') tenantId: string) {
    return this.predictiveInsights.getUpsellOpportunities(tenantId);
  }

  @Get('predictive/revenue-forecast')
  async getRevenueForcast(@Param('tenantId') tenantId: string, @Query('months') months: string = '6') {
    return this.predictiveInsights.getRevenueForcast(tenantId, parseInt(months));
  }

  @Get('predictive/growth-metrics')
  async getGrowthMetrics(@Param('tenantId') tenantId: string) {
    return this.predictiveInsights.getGrowthMetrics(tenantId);
  }

  @Get('predictive/all-metrics')
  async getAllPredictiveMetrics(@Param('tenantId') tenantId: string) {
    return this.predictiveInsights.getPredictiveMetrics(tenantId);
  }
}
