USE [TrailAppDB]
GO

/****** Object:  Trigger [CW2].[trg_AfterUserInsert]    Script Date: 12/3/2026 2:29:33 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE   TRIGGER [CW2].[trg_AfterUserInsert]
ON [CW2].[Users]
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO CW2.UserLog (UserID, Username, Action)
    SELECT UserID, Username, 'INSERT'
    FROM inserted;
END

GO

ALTER TABLE [CW2].[Users] DISABLE TRIGGER [trg_AfterUserInsert]
GO


