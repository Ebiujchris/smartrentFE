import api from '@/lib/api';
import type { Unit, UnitStatus } from '@/services/property.service';

export const unitService = {
  async getDetails(unitId: string): Promise<Unit> {
    const response = await api.get(`/properties/units/${unitId}`);
    return response.data;
  },

  async updateStatus(unitId: string, status: UnitStatus): Promise<Unit> {
    const response = await api.patch(`/units/${unitId}`, { status });
    return response.data;
  },
};
