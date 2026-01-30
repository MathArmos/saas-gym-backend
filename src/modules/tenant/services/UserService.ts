import { User, UserWithoutPassword, CreateUserInput, UpdateUserInput } from '../models/User';
import { TenantRole } from '../models/enums';
import InMemoryUserRepository from '../repositories/in-memory/InMemoryUserRepository';
import PasswordService from '../../auth/services/PasswordService';
import { NotFoundError, ConflictError } from '../../../shared/errors';

type UserRepository = InMemoryUserRepository;

class UserService {

    constructor(
        private readonly _userRepository: UserRepository
    ) {}

    private excludePassword(user: User): UserWithoutPassword {
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword;
    }

    async createUser(data: CreateUserInput): Promise<UserWithoutPassword> {
        // Verifica email unico por tenant
        const existingByEmail = await this._userRepository.findByEmail(data.email, data.tenantId);
        if (existingByEmail) {
            throw new ConflictError('Email ja esta em uso neste tenant');
        }

        // Verifica CPF unico por tenant (se informado)
        if (data.cpf) {
            const existingByCpf = await this._userRepository.findByCpf(data.cpf, data.tenantId);
            if (existingByCpf) {
                throw new ConflictError('CPF ja esta em uso neste tenant');
            }
        }

        // Hash da senha
        const hashedPassword = await PasswordService.hash(data.password);

        // Converte role string para enum
        const role = data.role ? TenantRole[data.role] : TenantRole.RECEPTIONIST;

        const user = await this._userRepository.create({
            ...data,
            password: hashedPassword,
            role
        });

        return this.excludePassword(user);
    }

    async getAllUsers(tenantId: string): Promise<UserWithoutPassword[]> {
        const users = await this._userRepository.findAll(tenantId);
        // Retorna apenas users ativos e sem password
        return users
            .filter(u => u.isActive)
            .map(u => this.excludePassword(u));
    }

    async getUserById(id: string, tenantId: string): Promise<UserWithoutPassword> {
        const user = await this._userRepository.findById(id, tenantId);

        if (!user) {
            throw new NotFoundError('Usuario nao encontrado');
        }

        return this.excludePassword(user);
    }

    async updateUser(id: string, tenantId: string, data: UpdateUserInput): Promise<UserWithoutPassword> {
        const existingUser = await this._userRepository.findById(id, tenantId);

        if (!existingUser) {
            throw new NotFoundError('Usuario nao encontrado');
        }

        // Verifica email unico se estiver sendo alterado
        if (data.email && data.email !== existingUser.email) {
            const userWithSameEmail = await this._userRepository.findByEmail(data.email, tenantId);
            if (userWithSameEmail) {
                throw new ConflictError('Email ja esta em uso neste tenant');
            }
        }

        // Verifica CPF unico se estiver sendo alterado
        if (data.cpf && data.cpf !== existingUser.cpf) {
            const userWithSameCpf = await this._userRepository.findByCpf(data.cpf, tenantId);
            if (userWithSameCpf) {
                throw new ConflictError('CPF ja esta em uso neste tenant');
            }
        }

        // Prepara dados para update
        let updateData: any = { ...data };

        // Hash da nova senha se informada
        if (data.password) {
            updateData.password = await PasswordService.hash(data.password);
        }

        // Converte role string para enum se informada
        if (data.role) {
            updateData.role = TenantRole[data.role];
        }

        const updatedUser = await this._userRepository.update(id, tenantId, updateData);

        if (!updatedUser) {
            throw new NotFoundError('Usuario nao encontrado');
        }

        return this.excludePassword(updatedUser);
    }

    async archiveUser(id: string, tenantId: string): Promise<UserWithoutPassword> {
        const existingUser = await this._userRepository.findById(id, tenantId);

        if (!existingUser) {
            throw new NotFoundError('Usuario nao encontrado');
        }

        if (!existingUser.isActive) {
            throw new ConflictError('Usuario ja esta arquivado');
        }

        const archivedUser = await this._userRepository.archive(id, tenantId);

        if (!archivedUser) {
            throw new NotFoundError('Usuario nao encontrado');
        }

        return this.excludePassword(archivedUser);
    }
}

export default UserService;
