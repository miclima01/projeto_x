import { Router } from 'express';
import multer from 'multer';
import productsController from './products.controller.js';
import { validate } from '../../middlewares/validation.middleware.js';
import { authMiddleware } from '../../middlewares/auth.middleware.js';
import { productsValidators } from './products.validator.js';

const router = Router();

// Configuração do Multer para upload de imagens
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: (req, file, cb) => {
    // Aceita apenas imagens
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// Todas as rotas de produtos requerem autenticação
router.use(authMiddleware);

// Upload de imagem (deve vir antes das rotas com :id)
router.post('/upload', upload.single('file'), productsController.uploadImage);

// Listar produtos
router.get(
  '/',
  validate(productsValidators.list, 'query'),
  productsController.list
);

// Obter detalhes de um produto
router.get('/:id', productsController.getById);

// Criar novo produto
router.post(
  '/',
  validate(productsValidators.create),
  productsController.create
);

// Atualizar produto
router.put(
  '/:id',
  validate(productsValidators.update),
  productsController.update
);

// Deletar produto
router.delete('/:id', productsController.delete);

export default router;
