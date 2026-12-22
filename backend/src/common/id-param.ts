import { z } from 'zod';

/** Valida ids de rota (todos os ids do sistema são UUID). Id inválido = 400. */
export const idSchema = z.uuid('Id inválido');
