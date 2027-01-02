import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { NecordModule } from 'necord';
import { AuthController } from './auth/auth.controller';
import { AvailabilityController } from './availability/availability.controller';
import { AuthGuard } from './auth/auth.guard';
import { AuthService } from './auth/auth.service';
import { PrefsService } from './auth/prefs.service';
import { config } from './config';
import { BankController } from './bank/bank.controller';
import { BankService } from './bank/bank.service';
import { LoansController } from './bank/loans.controller';
import { LoansService } from './bank/loans.service';
import { BillsController } from './bank/bills.controller';
import { BillsService } from './bank/bills.service';
import { WillService } from './bank/will.service';
import { FixerBuyingService } from './bank/fixer-buying.service';
import { MoneyService } from './bank/money.service';
import { ChatsController } from './chats/chats.controller';
import { GifsController } from './chats/gifs.controller';
import { GifsService } from './chats/gifs.service';
import { DiceController } from './dice/dice.controller';
import { QuinnService } from './dice/quinn.service';
import { ChatsService } from './chats/chats.service';
import { AchievementsController } from './crews/achievements.controller';
import { SubscriptionsController } from './runners/subscriptions.controller';
import { ReputationController } from './runners/reputation.controller';
import { RumoursController } from './runners/rumours.controller';
import { ExecTeamController } from './runners/exec-team.controller';
import { ExecTeamService } from './runners/exec-team.service';
import { NightMarketController } from './runners/night-market.controller';
import { NightMarketService } from './runners/night-market.service';
import { AddictionsController } from './runners/addictions.controller';
import { AddictionsService } from './runners/addictions.service';
import { InjuriesController } from './runners/injuries.controller';
import { InjuriesService } from './runners/injuries.service';
import { RumoursService } from './runners/rumours.service';
import { ReputationService } from './runners/reputation.service';
import { SubscriptionsService } from './runners/subscriptions.service';
import { AchievementsService } from './crews/achievements.service';
import { CrewsController } from './crews/crews.controller';
import { CrewsService } from './crews/crews.service';
import { HomebrewController } from './compendium/homebrew.controller';
import { HomebrewService } from './compendium/homebrew.service';
import { InventionsController } from './inventions/inventions.controller';
import { InventionsService } from './inventions/inventions.service';
import { ProjectsController } from './projects/projects.controller';
import { ProjectsService } from './projects/projects.service';
import { SchematicsService } from './projects/schematics.service';
import { AllFilesController } from './files/all-files.controller';
import { AllFilesService } from './files/all-files.service';
import { FilesController } from './files/files.controller';
import { FilesService } from './files/files.service';
import { GarageController } from './garage/garage.controller';
import { GarageService } from './garage/garage.service';
import { ParkingController } from './garage/parking.controller';
import { ParkingService } from './garage/parking.service';
import { MotorpoolController } from './garage/motorpool.controller';
import { MotorpoolService } from './garage/motorpool.service';
import { InventoryController } from './inventory/inventory.controller';
import { InventoryService } from './inventory/inventory.service';
import { HqController } from './crews/hq.controller';
import { NetController, OwnNetController } from './crews/net.controller';
import { NetService } from './crews/net.service';
import { PlansController } from './crews/plans.controller';
import { PlansService } from './crews/plans.service';
import { HqService } from './crews/hq.service';
import { CacheService } from './cache/cache.service';
import { CleanupService } from './library/cleanup.service';
import { ConfigController, ImagesController } from './library/images.controller';
import { LiveGateway } from './live/live.gateway';
import { LiveService } from './live/live.service';
import { LiveFlushInterceptor } from './live/live.interceptor';
import { PrismaService } from './prisma/prisma.service';
import { StorageService } from './storage/storage.service';
import { EmojiService } from './discord/emoji.service';
import { BotProfileService } from './discord/bot-profile.service';
import { CardEmbeds } from './discord/card-embeds.service';
import { ChatInteractions, OocCommand } from './discord/chat.interactions';
import { ChatRelayService } from './discord/chat-relay.service';
import { InCharacterInteractions, InCharacterService } from './discord/in-character.service';
import { Commands } from './discord/commands';
import { botIntents } from './discord/intents';
import { CouponInteractions } from './discord/coupon.interactions';
import { CrewInteractions } from './discord/crew.interactions';
import { GigInteractions } from './discord/gig.interactions';
import { GigPostService } from './discord/gig-post.service';
import { MembersService } from './discord/members.service';
import { NewsPostService } from './discord/news-post.service';
import { NotifyService } from './discord/notify.service';
import { SettingsController } from './settings/settings.controller';
import { DiscountsService } from './settings/discounts.service';
import { SettingsService } from './settings/settings.service';
import { GigsController } from './gigs/gigs.controller';
import { OperationsController } from './gigs/operations.controller';
import { GigsService } from './gigs/gigs.service';
import { GigRecordsController } from './gigs/gig-records.controller';
import { GigRecordsService } from './gigs/gig-records.service';
import { LibraryController } from './library/library.controller';
import { LibraryService } from './library/library.service';
import { ActivitiesController } from './runners/activities.controller';
import { ActivitiesService } from './runners/activities.service';
import { AdminCutService } from './runners/admin-cut.service';
import { ImprovementService } from './runners/ip.service';
import { RunnersController } from './runners/runners.controller';
import { DowntimeService } from './runners/downtime.service';
import { RunnersService } from './runners/runners.service';
import { SharingService } from './runners/sharing.service';
import { FurnishingsService } from './runners/furnishings.service';
import { DebriefService } from './gigs/debrief.service';
import { OperationsService } from './gigs/operations.service';
import { LinkPreviewService } from './link-preview/link-preview.service';
import { PropertiesController } from './properties/properties.controller';
import { HoldingsController } from './properties/holdings.controller';
import { HoldingsService } from './properties/holdings.service';
import { PropertiesService } from './properties/properties.service';
import { PushController } from './push/push.controller';
import { PushService } from './push/push.service';
import { NewsController, NewsPicturesController } from './news/news.controller';
import { NewsService } from './news/news.service';
import { CouponsService } from './rewards/coupons.service';
import { RewardsController } from './rewards/rewards.controller';
import { RewardsService } from './rewards/rewards.service';

// One module. The app is small enough that splitting it up would only add files.
@Module({
    imports: [
        ScheduleModule.forRoot(),
        // Messages, their text and typing are for chats' threads (see botIntents)
        NecordModule.forRootAsync({ useFactory: async () => ({ token: config.DISCORD_TOKEN, intents: await botIntents() }) }),
    ],
    controllers: [AuthController, AvailabilityController, GigsController, OperationsController, GigRecordsController, CrewsController, AchievementsController, SubscriptionsController, ReputationController, RumoursController, ExecTeamController, NightMarketController, AddictionsController, InjuriesController, HqController, GarageController, ParkingController, MotorpoolController, InventoryController, NetController, PlansController, OwnNetController, FilesController, AllFilesController, SettingsController, LibraryController, RunnersController, ActivitiesController, PropertiesController, HoldingsController, HomebrewController, InventionsController, ProjectsController, RewardsController, ImagesController, ConfigController, ChatsController, GifsController, DiceController, BankController, LoansController, BillsController, PushController, NewsPicturesController, NewsController],
    providers: [
        GifsService,
        QuinnService,
        LiveService,
        LiveGateway,
        // Live updates for a request go out once it's answered, after its writes have committed
        { provide: APP_INTERCEPTOR, useClass: LiveFlushInterceptor },
        PrismaService,
        // No arguments: they connect to REDIS_URL and S3 from the config (tests pass their own)
        { provide: CacheService, useFactory: () => new CacheService() },
        { provide: StorageService, useFactory: () => new StorageService() },
        CleanupService,
        AuthService,
        AuthGuard,
        PrefsService,
        SettingsService,
        DiscountsService,
        LibraryService,
        MembersService,
        EmojiService,
        GigPostService,
        NotifyService,
        GigInteractions,
        CrewInteractions,
        CouponInteractions,
        Commands,
        BotProfileService,
        GigsService,
        DebriefService,
        OperationsService,
        GigRecordsService,
        DowntimeService,
        ActivitiesService,
        PropertiesService,
        HoldingsService,
        HomebrewService,
        InventionsService,
        ProjectsService,
        SchematicsService,
        AdminCutService,
        ImprovementService,
        RunnersService,
        SharingService,
        FurnishingsService,
        CrewsService,
        InventoryService,
        HqService,
        AchievementsService,
        SubscriptionsService,
        ReputationService,
        RumoursService,
        ExecTeamService,
        NightMarketService,
        AddictionsService,
        InjuriesService,
        MotorpoolService,
        ParkingService,
        GarageService,
        NetService,
        PlansService,
        FilesService,
        AllFilesService,
        LinkPreviewService,
        PushService,
        BankService,
        LoansService,
        BillsService,
        WillService,
        MoneyService,
        FixerBuyingService,
        ChatsService,
        CardEmbeds,
        ChatRelayService,
        ChatInteractions,
        OocCommand,
        InCharacterService,
        InCharacterInteractions,
        NewsService,
        NewsPostService,
        RewardsService,
        CouponsService,
    ],
})
export class AppModule {}
