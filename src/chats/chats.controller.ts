import { Body, Controller, Delete, ForbiddenException, Get, HttpCode, Optional, Param, ParseUUIDPipe, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser, FromSidebar, SidebarMay } from '../auth/auth.guard';
import {
    chatMessageInput,
    type ChatMessageInput,
    chatNotifyInput,
    editMessageInput,
    type EditMessageInput,
    type Me,
    newChatInput,
    type NewChatInput,
    renameChatInput,
    runnerRefInput,
} from '../shared/schemas';
import { ChatRelayService } from '../discord/chat-relay.service';
import { config } from '../config';
import { ZodPipe } from '../zod.pipe';
import { ChatsService } from './chats.service';
import { GifsService } from './gifs.service';

@Controller('api/chats')
@UseGuards(AuthGuard)
export class ChatsController {
    constructor(
        private readonly chats: ChatsService,
        private readonly relay: ChatRelayService,
        @Optional() private readonly gifs?: GifsService,
    ) {}

    /** The Discord server's own emoji and stickers, for the composer's pickers. */
    @Get('expressions')
    async expressions() {
        return { ...(await this.relay.expressions()), gifs: !!this.gifs?.ready() };
    }

    /** Cards for links to runners, fixers, crews and gigs in a message: ?path=/runners/rook */
    @Get('card')
    async card(@Query('path') path = '') {
        const [card] = await this.relay.cards(`${config.PUBLIC_URL}${path}`);
        return card ? { path: card.path, title: card.title, description: card.description, image: card.picture ?? card.image } : null;
    }

    /** Newest first. Archived ones (finished gigs, gone crews) with ?archived=1, closed ones with ?closed=1. */
    @Get()
    list(@CurrentUser() user: Me, @Query('archived') archived?: string, @Query('closed') closed?: string) {
        return this.chats.list(user, { archived: archived === '1', closed: closed === '1' });
    }

    /** Admins: every chat, players' own included (All chats). Archived ones too with ?archived=1. */
    @Get('everything')
    everything(@CurrentUser() user: Me, @Query('archived') archived?: string) {
        return this.chats.everything(user, { archived: archived === '1' });
    }

    /** The chats the signed in player gets push notifications for. */
    @Get('notifying')
    notifying(@CurrentUser() user: Me) {
        return this.chats.notifying(user);
    }

    /** A chat from its web address after /messages/ (?path=crew/static-wolves). */
    @Get('find')
    find(@CurrentUser() user: Me, @Query('path') path?: string) {
        return this.chats.at(user, (path ?? '').slice(0, 300));
    }

    /** Who you can start chats as (?side=as) or message (?side=to). */
    @Get('characters')
    characters(@CurrentUser() user: Me, @Query('side') side?: string) {
        return this.chats.characters(user, side === 'as' ? 'as' : 'to');
    }

    @Post()
    @SidebarMay()
    create(@CurrentUser() user: Me, @Body(new ZodPipe(newChatInput)) body: NewChatInput) {
        return this.chats.create(user, body);
    }

    @Get(':id')
    get(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.chats.get(user, id);
    }

    @Patch(':id')
    rename(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(renameChatInput)) body: { name: string | null }) {
        return this.chats.rename(user, id, body.name);
    }

    @Get(':id/messages')
    messages(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Query('before', new ParseUUIDPipe({ optional: true })) before?: string) {
        return this.chats.messages(user, id, before);
    }

    @Post(':id/messages')
    @SidebarMay()
    send(@CurrentUser() user: Me, @FromSidebar() sidebar: boolean, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(chatMessageInput)) body: ChatMessageInput) {
        // Words, emoji, stickers, GIFs and records from the sidebar: money, files and pictures on Deadline itself
        if (sidebar && (body.transfer || body.request || body.files.length || body.imageIds.length)) throw new ForbiddenException('Send money, files and pictures on Deadline itself.');
        return this.chats.send(user, id, body, { stickers: this.relay.stickers(body.stickerIds) });
    }

    /** A file sent with a message, opened. */
    @Get(':id/files/:fileId')
    async file(@CurrentUser() user: Me, @Param('fileId', ParseUUIDPipe) fileId: string) {
        return (await this.chats.fileSent(user, fileId)).file;
    }

    @Patch(':id/messages/:messageId')
    @SidebarMay()
    edit(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('messageId', ParseUUIDPipe) messageId: string, @Body(new ZodPipe(editMessageInput)) body: EditMessageInput) {
        return this.chats.edit(user, id, messageId, body.body, body.note);
    }

    @Delete(':id/messages/:messageId')
    @SidebarMay()
    remove(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('messageId', ParseUUIDPipe) messageId: string) {
        return this.chats.remove(user, id, messageId);
    }

    @Post(':id/members')
    addMember(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(runnerRefInput)) body: { runnerId: string }) {
        return this.chats.addMember(user, id, body.runnerId);
    }

    @Delete(':id/members/:runnerId')
    @HttpCode(204)
    async leave(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('runnerId', ParseUUIDPipe) runnerId: string) {
        await this.chats.leave(user, id, runnerId);
    }

    @Post(':id/read')
    @SidebarMay()
    @HttpCode(204)
    async read(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        await this.chats.read(user, id);
    }

    /** Closes the chat for the signed in player ({ on: true }), or reopens it. */
    @Put(':id/closed')
    @HttpCode(204)
    async closed(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(chatNotifyInput)) body: { on: boolean }) {
        await this.chats.setClosed(user, id, body.on);
    }

    @Put(':id/notify')
    @HttpCode(204)
    async notify(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(chatNotifyInput)) body: { on: boolean }) {
        await this.chats.setNotify(user, id, body.on);
    }
}
