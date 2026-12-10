import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { buildMe } from './domain/me';
import { JwtAuthGuard } from './guards';

@Controller('me')
export class MeController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async me(@Req() req: Request) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: req.user!.sub } });
    return buildMe({ id: user.id, name: user.name, email: user.email, role: user.role }, new Date());
  }
}
