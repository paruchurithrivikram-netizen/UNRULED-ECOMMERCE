import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { StorageService } from './storage.service';
import { AdminJwtGuard } from '../common/guards/admin-jwt.guard';

class PresignDto {
  @IsString()
  filename!: string;

  @IsString()
  contentType!: string;
}

@ApiTags('Admin Media Storage (S3 / CloudFront)')
@ApiBearerAuth('admin-jwt')
@UseGuards(AdminJwtGuard)
@Controller('admin/storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post('presign')
  async presign(@Body() dto: PresignDto) {
    return {
      success: true,
      data: await this.storageService.createPresignedUpload(
        dto.filename,
        dto.contentType,
      ),
    };
  }

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Image file is required');
    return {
      success: true,
      data: await this.storageService.uploadFileBuffer(file),
    };
  }
}
