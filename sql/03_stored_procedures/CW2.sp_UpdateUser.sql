USE [TrailAppDB]
GO

/****** Object:  StoredProcedure [CW2].[sp_UpdateUser]    Script Date: 12/3/2026 2:24:49 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE   PROCEDURE [CW2].[sp_UpdateUser]
    @UserID INT,
    @Username VARCHAR(50),
    @Email VARCHAR(100) = NULL,
    @RoleID INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    ;IF NOT EXISTS (SELECT 1 FROM CW2.Users WHERE UserID = @UserID)
    BEGIN
        THROW 50002, 'User not found.', 1;
    END;

    UPDATE CW2.Users
    SET Username = @Username,
        Email = COALESCE(@Email, Email),
        RoleID = COALESCE(@RoleID, RoleID)
    OUTPUT INSERTED.UserID, INSERTED.Username, INSERTED.Email, INSERTED.RoleID
    WHERE UserID = @UserID;
END

GO


