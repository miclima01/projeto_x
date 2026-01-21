import { supabaseAdmin } from '../../config/supabase.js';
import { CHARGE_STATUS } from '../../config/constants.js';

/**
 * Serviço de dashboard
 */
class DashboardService {
  /**
   * Obter resumo geral
   */
  async getSummary(userId) {
    // Total de cobranças por status
    const { data: charges } = await supabaseAdmin
      .from('charges')
      .select('status, product_price, paid_at')
      .eq('user_id', userId);

    const summary = {
      totalCharges: charges.length,
      pendingCharges: 0,
      sentCharges: 0,
      paidCharges: 0,
      expiredCharges: 0,
      failedCharges: 0,
      totalRevenue: 0,
      pendingRevenue: 0,
      revenueThisMonth: 0,
      conversionRate: 0,
    };

    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    charges.forEach((charge) => {
      const price = parseFloat(charge.product_price);

      switch (charge.status) {
        case CHARGE_STATUS.PENDING:
        case CHARGE_STATUS.SCHEDULED:
          summary.pendingCharges++;
          summary.pendingRevenue += price;
          break;
        case CHARGE_STATUS.SENT:
        case CHARGE_STATUS.DELIVERED:
        case CHARGE_STATUS.READ:
          summary.sentCharges++;
          summary.pendingRevenue += price;
          break;
        case CHARGE_STATUS.PAID:
          summary.paidCharges++;
          summary.totalRevenue += price;
          if (new Date(charge.paid_at) >= firstDayOfMonth) {
            summary.revenueThisMonth += price;
          }
          break;
        case CHARGE_STATUS.EXPIRED:
          summary.expiredCharges++;
          break;
        case CHARGE_STATUS.FAILED:
          summary.failedCharges++;
          break;
      }
    });

    // Taxa de conversão
    const totalSent = summary.sentCharges + summary.paidCharges;
    if (totalSent > 0) {
      summary.conversionRate = (summary.paidCharges / totalSent) * 100;
    }

    return summary;
  }

  /**
   * Obter cobranças por status (para gráficos)
   */
  async getChargesByStatus(userId) {
    const { data: charges } = await supabaseAdmin
      .from('charges')
      .select('status')
      .eq('user_id', userId);

    const statusCounts = {};
    let total = charges.length;

    charges.forEach((charge) => {
      statusCounts[charge.status] = (statusCounts[charge.status] || 0) + 1;
    });

    return Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count,
      percentage: total > 0 ? (count / total) * 100 : 0,
    }));
  }

  /**
   * Obter gráfico de receita (últimos 6 meses)
   */
  async getRevenueChart(userId) {
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const { data: charges } = await supabaseAdmin
      .from('charges')
      .select('paid_at, product_price')
      .eq('user_id', userId)
      .eq('status', CHARGE_STATUS.PAID)
      .gte('paid_at', sixMonthsAgo.toISOString());

    // Agrupar por mês
    const monthlyRevenue = {};

    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthlyRevenue[key] = 0;
    }

    charges.forEach((charge) => {
      const date = new Date(charge.paid_at);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (monthlyRevenue[key] !== undefined) {
        monthlyRevenue[key] += parseFloat(charge.product_price);
      }
    });

    return Object.entries(monthlyRevenue).map(([month, revenue]) => ({
      month,
      revenue: Math.round(revenue * 100) / 100,
    }));
  }

  /**
   * Obter cobranças recentes (últimas 10)
   */
  async getRecentCharges(userId) {
    const { data: charges } = await supabaseAdmin
      .from('charges')
      .select('id, customer_name, customer_phone, product_name, product_price, status, sent_at, paid_at, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(10);

    return charges;
  }
}

export default new DashboardService();
