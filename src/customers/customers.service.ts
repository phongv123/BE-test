import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Customer, CustomerDocument } from './schemas/customer.schema';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import * as nodemailer from 'nodemailer';

@Injectable()
export class CustomersService {
  constructor(
    @InjectModel(Customer.name) private customerModel: Model<CustomerDocument>,
  ) { }

  // Create Customer + gửi mail
  async create(createCustomerDto: CreateCustomerDto): Promise<Customer> {
    // 1. Lưu vào MongoDB
    const newCustomer = new this.customerModel(createCustomerDto);
    await newCustomer.save();

    // 2. Gửi email xác nhận (không làm fail request nếu gửi mail lỗi)
    try {
      await this.sendEmailToCustomer(createCustomerDto);
    } catch (error) {
      console.error('Lỗi khi gửi email:', error.message);
    }

    return newCustomer;
  }

  // Lấy tất cả khách hàng
  async findAll(): Promise<Customer[]> {
    return this.customerModel.find().exec();
  }

  // Lấy 1 khách hàng theo ID
  async findOne(id: string): Promise<Customer> {
    const customer = await this.customerModel.findById(id).exec();
    if (!customer) {
      throw new NotFoundException(`Customer với id ${id} không tồn tại`);
    }
    return customer;
  }

  // Cập nhật khách hàng
  async update(id: string, updateData: UpdateCustomerDto): Promise<Customer> {
    const updated = await this.customerModel
      .findByIdAndUpdate(id, updateData, { new: true })
      .exec();

    if (!updated) {
      throw new NotFoundException(`Customer với id ${id} không tồn tại`);
    }

    return updated;
  }

  // Xóa khách hàng
  async remove(id: string): Promise<Customer> {
    const deleted = await this.customerModel.findByIdAndDelete(id).exec();
    if (!deleted) {
      throw new NotFoundException(`Customer với id ${id} không tồn tại`);
    }
    return deleted;
  }

  // Hàm gửi email
  private async sendEmailToCustomer(data: CreateCustomerDto) {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: `"Hệ thống tư vấn" <${process.env.EMAIL_USER}>`,
      to: data.email,
      subject: 'Xác nhận đăng ký tư vấn',
      text: `Xin chào ${data.name}, cảm ơn bạn đã đăng ký tư vấn. Chúng tôi sẽ liên hệ qua số ${data.phone}.`,
    });
  }
}
