import { Router } from 'express';
import { prisma } from '../../config/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
export const usersRouter = Router();
usersRouter.use(requireAuth);
usersRouter.get('/', async (req,res,next) => {
  try { const users=await prisma.user.findMany({where:{organizationId:req.user!.organizationId,status:'ACTIVE'},select:{id:true,name:true,email:true,role:true},orderBy:{name:'asc'},take:100}); res.json({data:users}); }
  catch(error){next(error);}
});
