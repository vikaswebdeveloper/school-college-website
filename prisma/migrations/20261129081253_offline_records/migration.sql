/*
  Warnings:

  - You are about to drop the `Application` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "AdmissionStatus" AS ENUM ('APPLIED', 'SHORTLISTED', 'SELECTED', 'WAITLISTED', 'REJECTED', 'ADMITTED');

-- DropForeignKey
ALTER TABLE "Application" DROP CONSTRAINT "Application_userId_fkey";

-- DropTable
DROP TABLE "Application";

-- DropEnum
DROP TYPE "AppStatus";

-- CreateTable
CREATE TABLE "AdmissionRecord" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "program" TEXT NOT NULL,
    "status" "AdmissionStatus" NOT NULL DEFAULT 'APPLIED',
    "meritRank" INTEGER,
    "meritPublishedAt" TIMESTAMP(3),
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdmissionRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceRecord" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "month" DATE NOT NULL,
    "held" INTEGER NOT NULL,
    "attended" INTEGER NOT NULL,
    "enteredById" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AttendanceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdmissionRecord_reference_key" ON "AdmissionRecord"("reference");

-- CreateIndex
CREATE INDEX "AdmissionRecord_status_program_idx" ON "AdmissionRecord"("status", "program");

-- CreateIndex
CREATE INDEX "AdmissionRecord_email_idx" ON "AdmissionRecord"("email");

-- CreateIndex
CREATE INDEX "AttendanceRecord_subjectId_month_idx" ON "AttendanceRecord"("subjectId", "month");

-- CreateIndex
CREATE UNIQUE INDEX "AttendanceRecord_studentId_subjectId_month_key" ON "AttendanceRecord"("studentId", "subjectId", "month");

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
