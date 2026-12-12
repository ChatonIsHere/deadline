import { Body, Controller, Delete, Get, HttpCode, Param, ParseEnumPipe, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { fileEdit, type FileEdit, fileInput, type FileInput, fileKeep, type FileKeep, fileMove, type FileMove, type FileOwner, fileSend, type FileSend, folderInput, type FolderInput } from '../shared/files';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { FilesService } from './files.service';

type Kind = FileOwner['kind'];
const OwnerKind = () => Param('kind', new ParseEnumPipe({ crews: 'crews', runners: 'runners' }));
const OwnerId = () => Param('id', ParseUUIDPipe);
const FileId = () => Param('fileId', ParseUUIDPipe);

/** A crew's or a runner's files (see FilesService): /api/files/crews/<id>, /api/files/runners/<id>. */
@Controller('api/files/:kind/:id')
@UseGuards(AuthGuard)
export class FilesController {
    constructor(private readonly files: FilesService) {}

    @Get()
    list(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string) {
        return this.files.list(user, { kind, id });
    }

    @Post()
    add(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @Body(new ZodPipe(fileInput)) body: FileInput) {
        return this.files.addFile(user, { kind, id }, body);
    }

    @Post('folders')
    addFolder(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @Body(new ZodPipe(folderInput)) body: FolderInput) {
        return this.files.addFolder(user, { kind, id }, body);
    }

    /** Keeps a copy of a file sent with a message. */
    @Post('keep')
    keep(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @Body(new ZodPipe(fileKeep)) body: FileKeep) {
        return this.files.keep(user, { kind, id }, body);
    }

    @Get(':fileId')
    get(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @FileId() fileId: string) {
        return this.files.get(user, { kind, id }, fileId);
    }

    @Put(':fileId')
    save(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @FileId() fileId: string, @Body(new ZodPipe(fileEdit)) body: FileEdit) {
        return this.files.save(user, { kind, id }, fileId, body);
    }

    @Post(':fileId/move')
    move(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @FileId() fileId: string, @Body(new ZodPipe(fileMove)) body: FileMove) {
        return this.files.move(user, { kind, id }, fileId, body.place);
    }

    @Post(':fileId/send')
    @HttpCode(204)
    async send(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @FileId() fileId: string, @Body(new ZodPipe(fileSend)) body: FileSend) {
        await this.files.send(user, { kind, id }, fileId, body.to);
    }

    @Delete(':fileId')
    @HttpCode(204)
    async remove(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @FileId() fileId: string) {
        await this.files.remove(user, { kind, id }, fileId);
    }
}
