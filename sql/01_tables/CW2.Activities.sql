USE [TrailAppDB]
GO

/****** Object:  Table [CW2].[Activities]    Script Date: 12/3/2026 2:06:24 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [CW2].[Activities](
	[ActivityRecordID] [int] IDENTITY(1,1) NOT NULL,
	[UserID] [int] NOT NULL,
	[TrailName] [varchar](120) NOT NULL,
	[ActivityType] [varchar](50) NOT NULL,
	[DistanceKm] [decimal](6, 2) NOT NULL,
	[DurationMins] [int] NOT NULL,
	[CompletedDate] [date] NOT NULL,
PRIMARY KEY CLUSTERED 
(
	[ActivityRecordID] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO

ALTER TABLE [CW2].[Activities] ADD  DEFAULT (CONVERT([date],getdate())) FOR [CompletedDate]
GO

ALTER TABLE [CW2].[Activities]  WITH CHECK ADD  CONSTRAINT [FK_CW2_Activities_User] FOREIGN KEY([UserID])
REFERENCES [CW2].[Users] ([UserID])
ON DELETE CASCADE
GO

ALTER TABLE [CW2].[Activities] CHECK CONSTRAINT [FK_CW2_Activities_User]
GO

ALTER TABLE [CW2].[Activities]  WITH CHECK ADD CHECK  (([DistanceKm]>(0)))
GO

ALTER TABLE [CW2].[Activities]  WITH CHECK ADD CHECK  (([DurationMins]>(0)))
GO


