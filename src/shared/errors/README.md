# Sistema de Erros Customizados

Sistema de tratamento de erros para mapeamento automático de status HTTP.

## Classes Disponíveis

### AppError (Base)
Classe base para todos os erros da aplicação.

```typescript
class AppError extends Error {
  statusCode: number;
  isOperational: boolean;
}
```

### NotFoundError (404)
Recurso não encontrado.

```typescript
throw new NotFoundError('Tenant não encontrado');
```

### ConflictError (409)
Conflito de dados (duplicatas, recursos em estado incompatível).

```typescript
throw new ConflictError('Email já cadastrado');
throw new ConflictError('Tenant já está arquivado');
```

### BadRequestError (400)
Requisição inválida.

```typescript
throw new BadRequestError('Plano não está ativo');
```

### ValidationError (400)
Erro de validação de regras de negócio.

```typescript
throw new ValidationError('Dados inválidos');
```

### UnauthorizedError (401)
Não autenticado.

```typescript
throw new UnauthorizedError('Token inválido');
```

### ForbiddenError (403)
Sem permissão.

```typescript
throw new ForbiddenError('Acesso negado');
```

## ErrorHandler

Utility para tratamento automático nos controllers.

### Uso nos Controllers

```typescript
import { ErrorHandler } from "../../../shared/errors";

class TenantController {
  createTenant = async (req: Request, res: Response) => {
    try {
      // Validação Yup
      await schema.validate(req.body);

      const result = await service.create(req.body);
      return res.status(201).json(result);
    } catch (err: any) {
      // Tratamento específico para ValidationError do Yup
      if (err.name === 'ValidationError') {
        return res.status(400).json({
          error: err.message,
          errors: err.errors
        });
      }
      // ErrorHandler mapeia automaticamente o status HTTP
      return ErrorHandler.handle(err, res);
    }
  }
}
```

### Mapeamento Automático

O ErrorHandler identifica a classe do erro e retorna o status HTTP correto:

| Erro | Status | Uso |
|------|--------|-----|
| NotFoundError | 404 | Recurso não existe |
| ConflictError | 409 | Duplicatas, conflitos |
| BadRequestError | 400 | Request inválido |
| ValidationError | 400 | Validação falhou |
| UnauthorizedError | 401 | Não autenticado |
| ForbiddenError | 403 | Sem permissão |
| Outros | 500 | Erro inesperado |

## Uso nos Services

```typescript
import { NotFoundError, ConflictError } from "../../../shared/errors";

class TenantService {
  async getTenantById(id: string) {
    const tenant = await repository.findById(id);

    if (!tenant) {
      throw new NotFoundError('Tenant não encontrado');
    }

    return tenant;
  }

  async createTenant(data: ICreateTenant) {
    const existing = await repository.findByEmail(data.email);

    if (existing) {
      throw new ConflictError('Email já cadastrado');
    }

    return repository.create(data);
  }
}
```

## Integração com PaymentGateway

Erros do gateway de pagamento são tratados automaticamente:

```typescript
try {
  const customer = await gateway.createCustomer(data);
} catch (error: any) {
  if (error instanceof PaymentGatewayError) {
    throw PaymentGatewayErrorHelper.mapToDomainError(error, 'Cliente');
  }
  throw error;
}
```

## Boas Práticas

1. **Use erros específicos** - Facilita debugging e manutenção
2. **Mensagens descritivas** - Ajudam o cliente a entender o problema
3. **Não capture erros genéricos** - Deixe ErrorHandler tratar
4. **Valide no controller** - ValidationError do Yup fica no controller
5. **Regras de negócio no service** - Use erros customizados no service
