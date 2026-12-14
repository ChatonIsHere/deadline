import { Body, Controller, Delete, Get, HttpCode, Param, ParseEnumPipe, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { accessSpot, type AccessSpot, fileAccessInput, type FileAccessInput } from '../shared/file-access';
import { fileEdit, type FileEdit, fileInput, type FileInput, fileKeep, type FileKeep, type FileOwner, filesPicked, type FilesPicked, filesPlace, type FilesPlace, filesSend, type FilesSend, folderInput, type FolderInput, MAIN_NODE, storageCopy, type StorageCopy, storageGive, type StorageGive, storageInput, type StorageInput, primaryInput, type PrimaryInput } from '../shared/files';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { FilesService } from './files.service';

type Kind = FileOwner['kind'];
const OwnerKind = () => Param('kind', new ParseEnumPipe({ crews: 'crews', runners: 'runners' }));
const OwnerId = () => Param('id', ParseUUIDPipe);
const FileId = () => Param('fileId', ParseUUIDPipe);
const StorageId = () => Param('node', ParseUUIDPipe);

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

    // ---- Several at once: all of them or none

    /** Somewhere among the same files, or someone else's. */
    @Post('move')
    move(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @Body(new ZodPipe(filesPlace)) body: FilesPlace) {
        return this.files.move(user, { kind, id }, body.ids, body.place, body.to ?? undefined);
    }

    @Post('copy')
    copy(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @Body(new ZodPipe(filesPlace)) body: FilesPlace) {
        return this.files.copy(user, { kind, id }, body.ids, body.place, body.to ?? undefined);
    }

    /** Copies to someone's Inbox. */
    @Post('send')
    @HttpCode(204)
    async send(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @Body(new ZodPipe(filesSend)) body: FilesSend) {
        await this.files.send(user, { kind, id }, body.ids, body.to);
    }

    @Post('delete')
    @HttpCode(204)
    async remove(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @Body(new ZodPipe(filesPicked)) body: FilesPicked) {
        await this.files.remove(user, { kind, id }, body.ids);
    }

    // ---- Who in a crew can do what with a drive, a folder or a file

    /** Reads them. A POST because which one it's about takes a body. */
    @Post('access')
    @HttpCode(200)
    access(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @Body(new ZodPipe(accessSpot)) body: { on: AccessSpot }) {
        return this.files.permissions(user, { kind, id }, body.on);
    }

    @Put('access')
    @HttpCode(204)
    async setAccess(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @Body(new ZodPipe(fileAccessInput)) body: FileAccessInput) {
        await this.files.setPermissions(user, { kind, id }, body);
    }

    // ---- Storages: a runner's devices and shards, and a crew's shards. `node` is "agent" for the runner's primary one, or its ID.

    @Post('storages')
    addStorage(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @Body(new ZodPipe(storageInput)) body: StorageInput) {
        return this.files.addStorage(user, { kind, id }, body);
    }

    /** Copies everything on any drive onto a new shard, yours or someone else's. */
    @Post('storages/copy')
    copyDrive(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @Body(new ZodPipe(storageCopy)) body: StorageCopy) {
        return this.files.copyDrive(user, { kind, id }, body);
    }

    /** Which of a crew's drives its Inbox is on. */
    @Put('storages/primary')
    @HttpCode(204)
    async setPrimary(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @Body(new ZodPipe(primaryInput)) body: PrimaryInput) {
        await this.files.setPrimary(user, { kind, id }, body.drive);
    }

    @Put('storages/agent')
    @HttpCode(204)
    async saveMain(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @Body(new ZodPipe(storageInput)) body: StorageInput) {
        await this.files.saveStorage(user, { kind, id }, MAIN_NODE, body);
    }

    @Put('storages/:node')
    @HttpCode(204)
    async saveStorage(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @StorageId() node: string, @Body(new ZodPipe(storageInput)) body: StorageInput) {
        await this.files.saveStorage(user, { kind, id }, node, body);
    }

    /** Hands a shard over, with everything on it. */
    @Post('storages/:node/give')
    @HttpCode(204)
    async give(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @StorageId() node: string, @Body(new ZodPipe(storageGive)) body: StorageGive) {
        await this.files.give(user, { kind, id }, node, body.to);
    }

    @Delete('storages/:node')
    @HttpCode(204)
    async removeStorage(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @StorageId() node: string) {
        await this.files.removeStorage(user, { kind, id }, node);
    }

    @Get(':fileId')
    get(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @FileId() fileId: string) {
        return this.files.get(user, { kind, id }, fileId);
    }

    @Put(':fileId')
    save(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @FileId() fileId: string, @Body(new ZodPipe(fileEdit)) body: FileEdit) {
        return this.files.save(user, { kind, id }, fileId, body);
    }
}
