import type { Request, Response } from 'express';
import { clinicService } from '../services/clinic.service';
import { sendSuccess } from '../utils/apiResponse';
import type {
  CreateClinicInput,
  ListClinicsQuery,
  UpdateClinicInput,
} from '../validators/clinic.validators';

/**
 * Clinic HTTP controllers. Each method assumes the request has already been
 * validated by the `validate` middleware, so inputs are trusted and typed.
 */
export const clinicController = {
  // GET /clinics  (public, filtered + paginated)
  async list(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as ListClinicsQuery;
    const { items, meta } = await clinicService.list(query);
    sendSuccess(res, items, 200, meta);
  },

  // GET /clinics/promoted  (public, home-page offers)
  async listPromoted(_req: Request, res: Response): Promise<void> {
    const clinics = await clinicService.listPromoted();
    sendSuccess(res, clinics);
  },

  // GET /clinics/:id  (public detail)
  async getById(req: Request, res: Response): Promise<void> {
    const clinic = await clinicService.getById(req.params.id);
    sendSuccess(res, clinic);
  },

  // POST /admin/clinics  (protected)
  async create(req: Request, res: Response): Promise<void> {
    const clinic = await clinicService.create(req.body as CreateClinicInput);
    sendSuccess(res, clinic, 201);
  },

  // PATCH /admin/clinics/:id  (protected)
  async update(req: Request, res: Response): Promise<void> {
    const clinic = await clinicService.update(req.params.id, req.body as UpdateClinicInput);
    sendSuccess(res, clinic);
  },

  // DELETE /admin/clinics/:id  (protected)
  async remove(req: Request, res: Response): Promise<void> {
    await clinicService.remove(req.params.id);
    sendSuccess(res, { id: req.params.id, deleted: true });
  },
};
