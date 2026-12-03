USE [TrailAppDB]
GO

/****** Object:  StoredProcedure [CW2].[sp_DeleteUser]    Script Date: 12/3/2026 2:22:18 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO


CREATE   PROCEDURE [CW2].[sp_DeleteUser]
    @UserID INT
AS
BEGIN
    SET NOCOUNT ON;

    ;IF NOT EXISTS (SELECT 1 FROM CW2.Users WHERE UserID = @UserID)
    BEGIN
        THROW 50003, 'User not found.', 1;
    END;

    DELETE FROM CW2.Users
    OUTPUT DELETED.UserID, DELETED.Username
    WHERE UserID = @UserID;
END

GO


