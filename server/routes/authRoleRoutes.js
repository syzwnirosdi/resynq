/** GET /api/auth/role verifies the actual PostgreSQL account role. */
import { Router } from 'express';
import jwt from 'jsonwebtoken';

export default function createAuthRoleRouter({pool, jwtSecret=process.env.JWT_SECRET}={}) {
  if (!pool?.query) throw new Error('Existing pg Pool required for authRoleRoutes');
  const router = Router();
  router.get('/role', async (req,res) => {
    const match = String(req.headers.authorization || '').match(/^Bearer\s+(\S+)$/i);
    if (!match || !jwtSecret) return res.status(401).json({success:false,message:'Sign in required.'});
    let claims;
    try { claims=jwt.verify(match[1],jwtSecret); }
    catch { return res.status(401).json({success:false,message:'Invalid or expired session.'}); }
    const uid=claims.userId;
    if (!Number.isInteger(Number(uid)) || Number(uid)<=0) return res.status(401).json({success:false,message:'Invalid user session.'});
    try {
      const {rows}=await pool.query(`SELECT user_id, full_name, email, username,
        role, is_verified, school_id FROM public.users WHERE user_id=$1 LIMIT 1`,[uid]);
      const u=rows[0];
      if (!u) return res.status(401).json({success:false,message:'Account not found.'});
      return res.json({success:true,user:{
        id:u.user_id,userId:u.user_id,name:u.full_name,fullName:u.full_name,
        email:u.role==='student'?u.email:null,
        username:u.role==='admin'?u.username:null,
        role:u.role,isVerified:u.is_verified===true,is_verified:u.is_verified===true,
        school_id:u.school_id,
      }});
    } catch(err) {
      console.error('[RESYNQ ROLE]',err);
      return res.status(500).json({success:false,message:'Unable to verify account role.'});
    }
  });
  return router;
}
