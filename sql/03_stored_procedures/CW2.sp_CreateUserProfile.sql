USE [TrailAppDB]
GO

/****** Object:  StoredProcedure [CW2].[sp_CreateUserProfile]    Script Date: 12/3/2026 2:21:49 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE   PROCEDURE [CW2].[sp_CreateUserProfile]
    @Username NVARCHAR(100),
    @Email NVARCHAR(150) = NULL,
    @Location NVARCHAR(150) = NULL,
    @PreferredActivities NVARCHAR(255) = NULL,
    @RoleName NVARCHAR(50) = N'User'
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (SELECT 1 FROM CW2.UserProfiles WHERE Username = @Username)
    BEGIN
        THROW 50001, 'Username already exists.', 1;
    END

    INSERT INTO CW2.UserProfiles (Username, Email, Location, PreferredActivities, RoleName)
    OUTPUT INSERTED.UserId, INSERTED.Username, INSERTED.Email, INSERTED.Location, INSERTED.PreferredActivities, INSERTED.RoleName
    VALUES (@Username, @Email, @Location, @PreferredActivities, @RoleName);
END

GO


