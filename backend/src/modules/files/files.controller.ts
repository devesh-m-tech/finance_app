import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiBearerAuth } from '@nestjs/swagger';
import { FilesService } from './files.service';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';

@ApiTags('Files')
@ApiBearerAuth()
@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post('upload')
  @RequirePermission('documents:upload')
  @ApiOperation({ summary: 'Upload document or photo (PDF, JPEG, PNG, max 10MB)' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
      fileFilter: (req: any, file: any, cb: any) => {
        const allowedTypes = [
          'application/pdf',
          'image/jpeg',
          'image/png',
          'image/webp',
        ];
        if (allowedTypes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(
            new BadRequestException(
              'Unsupported file format. Please upload PDF, JPG, PNG, or WebP files.'
            ),
            false
          );
        }
      },
    })
  )
  async uploadFile(
    @UploadedFile() file: any,
    @Query('folder') folder = 'documents'
  ) {
    if (!file) {
      throw new BadRequestException('No file attached or file rejected by format filter');
    }

    return this.filesService.uploadFile(
      file.buffer || Buffer.from([]),
      file.originalname || 'document.pdf',
      file.mimetype,
      folder
    );
  }
}
