USE [TrailAppDB]
GO

/****** Object:  StoredProcedure [CW2].[sp_InsertUser]    Script Date: 12/3/2026 2:24:41 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE   PROCEDURE [CW2].[sp_InsertUser]
    @Username VARCHAR(50),
    @Email VARCHAR(100) = NULL,
    @RoleID INT = 2
AS
BEGIN
    SET NOCOUNT ON;

    ;IF NOT EXISTS (SELECT 1 FROM CW2.ROLES WHERE RoleID = @RoleID)
    BEGIN
        THROW 50001, 'Invalid RoleID.', 1;
    END;

    DECLARE @InsertedUsers TABLE
    (
        UserID INT,
        Username VARCHAR(50),
        Email VARCHAR(100),
        RoleID INT
    );

    INSERT INTO CW2.Users (Username, Email, RoleID)
    OUTPUT INSERTED.UserID, INSERTED.Username, INSERTED.Email, INSERTED.RoleID
    INTO @InsertedUsers (UserID, Username, Email, RoleID)
    VALUES (@Username, @Email, @RoleID);

    SELECT UserID, Username, Email, RoleID
    FROM @InsertedUsers;
END

GO


