USE [TrailAppDB]
GO

/****** Object:  StoredProcedure [CW2].[sp_DeleteUserProfile]    Script Date: 12/3/2026 2:22:43 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE   PROCEDURE [CW2].[sp_DeleteUserProfile]
    @UserId INT
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (SELECT 1 FROM CW2.UserProfiles WHERE UserId = @UserId)
    BEGIN
        THROW 50003, 'User not found.', 1;
    END

    DELETE FROM CW2.UserProfiles
    OUTPUT DELETED.UserId, DELETED.Username
    WHERE UserId = @UserId;
END

GO


