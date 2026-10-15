import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Employee } from './entities/employee.entity';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { normalizePhoneNumber } from '../common/phone/phone.util';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeesRepository: Repository<Employee>,
  ) {}

  async create(dto: CreateEmployeeDto): Promise<Employee> {
    const phone = normalizePhoneNumber(dto.phone);
    const employee = this.employeesRepository.create({ ...dto, phone });

    try {
      return await this.employeesRepository.save(employee);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Bu telefon numarası zaten kayıtlı.');
      }
      throw error;
    }
  }

  async findAll(isActive?: boolean): Promise<Employee[]> {
    return this.employeesRepository.find({
      where: isActive === undefined ? {} : { isActive },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Employee> {
    const employee = await this.employeesRepository.findOneBy({ id });
    if (!employee) {
      throw new NotFoundException('Çalışan bulunamadı.');
    }
    return employee;
  }

  async update(id: string, dto: UpdateEmployeeDto): Promise<Employee> {
    const employee = await this.findOne(id);
    const patch = { ...dto };

    if (patch.phone) {
      patch.phone = normalizePhoneNumber(patch.phone);
    }

    Object.assign(employee, patch);

    try {
      return await this.employeesRepository.save(employee);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Bu telefon numarası zaten kayıtlı.');
      }
      throw error;
    }
  }

  async softDelete(id: string): Promise<Employee> {
    const employee = await this.findOne(id);
    employee.isActive = false;
    return this.employeesRepository.save(employee);
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      (error as { code?: string }).code === '23505'
    );
  }
}
