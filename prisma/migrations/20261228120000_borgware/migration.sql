-- Borgware: pieces that take 4 off maximum Humanity, counted apart from cyberware, for runners who turn it on
ALTER TABLE "runners" ADD COLUMN "borgware" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "runners" ADD COLUMN "borgware_on" BOOLEAN NOT NULL DEFAULT false;
