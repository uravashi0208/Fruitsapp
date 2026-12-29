// Admin panel URL. Set REACT_APP_ADMIN_PATH in frontend/.env (and ADMIN_PATH in backend/.env).
export const ADMIN_PATH = '/' + (process.env.REACT_APP_ADMIN_PATH || 'vf-control-x7k29q').replace(/^\/+|\/+$/g, '');
