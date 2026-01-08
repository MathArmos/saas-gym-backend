import { Router, Request, Response } from "express";

const routes = Router();

routes.post('/api/saas/tenants', (Req: Request, Res: Response) => {Res.json({ status: 'sucess' })})

export default routes;