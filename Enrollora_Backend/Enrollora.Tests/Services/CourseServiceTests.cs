
using Enrollora.Api.DTOs;
using Enrollora.Api.Models;
using Enrollora.Api.Repositories;
using Enrollora.Api.Services;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Enrollora.Tests.Services;

public class CourseServiceTests
{
    [Fact]
    public async Task CreateAsync_ValidRequest_CreatesCourseSuccessfully()
    {
        // Arrange
        using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(connection)
            .Options;

        await using var context = new AppDbContext(options);
        await context.Database.EnsureCreatedAsync();

        var courseRepository = new Repository<Course>(context);
        var enrollmentRepository = new Repository<Enrollment>(context);

        var service = new CourseService(
            courseRepository,
            enrollmentRepository);

        var request = new SaveCourseRequest
        {
            CourseName = "  ASP.NET Core  ",
            Duration = "  3 Months  ",
            Fees = 12000m,
            Capacity = 30,
            IsActive = true
        };

        // Act
        var result = await service.CreateAsync(
            request, CancellationToken.None);

        // Assert
        Assert.Equal("ASP.NET Core", result.CourseName);
        Assert.Equal("3 Months", result.Duration);
        Assert.Equal(12000m, result.Fees);
        Assert.Equal(30, result.Capacity);
        Assert.Equal(0, result.EnrolledCount);
        Assert.Equal(30, result.AvailableSeats);

        Assert.Equal(1, await context.Courses.CountAsync());
    }

    [Fact]
    public async Task UpdateAsync_ValidRequest_UpdatesCourseSuccessfully()
    {
        // Arrange
        using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(connection)
            .Options;

        await using var context = new AppDbContext(options);
        await context.Database.EnsureCreatedAsync();

        var course = new Course
        {
            CourseName = "Old Course",
            Duration = "2 Months",
            Fees = 5000m,
            Capacity = 20,
            IsActive = true
        };

        context.Courses.Add(course);
        await context.SaveChangesAsync();

        var service = new CourseService(
            new Repository<Course>(context),
            new Repository<Enrollment>(context));

        var request = new SaveCourseRequest
        {
            CourseName = "  ASP.NET Core  ",
            Duration = "  3 Months  ",
            Fees = 12000m,
            Capacity = 30,
            IsActive = true
        };

        // Act
        var result = await service.UpdateAsync(
            course.CourseId, request, CancellationToken.None);

        // Assert
        Assert.Equal("ASP.NET Core", result.CourseName);
        Assert.Equal("3 Months", result.Duration);
        Assert.Equal(12000m, result.Fees);
        Assert.Equal(30, result.Capacity);
        Assert.Equal(0, result.EnrolledCount);
        Assert.Equal(30, result.AvailableSeats);

        var updatedCourse = await context.Courses
            .FirstAsync(x => x.CourseId == course.CourseId);

        Assert.Equal("ASP.NET Core", updatedCourse.CourseName);
    }

    [Fact]
    public async Task UpdateAsync_CapacityBelowActiveEnrollments_ThrowsException()
    {
        // Arrange
        using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(connection)
            .Options;

        await using var context = new AppDbContext(options);
        await context.Database.EnsureCreatedAsync();

        var course = new Course
        {
            CourseName = "C#",
            Duration = "2 Months",
            Fees = 5000m,
            Capacity = 20,
            IsActive = true
        };

        context.Courses.Add(course);
        await context.SaveChangesAsync();

        // Add 10 active enrollments
        for (int i = 0; i < 10; i++)
        {
            context.Enrollments.Add(new Enrollment
            {
                CourseId = course.CourseId,
                Status = EnrollmentStatus.Active
            });
        }

        await context.SaveChangesAsync();

        var service = new CourseService(
            new Repository<Course>(context),
            new Repository<Enrollment>(context));

        var request = new SaveCourseRequest
        {
            CourseName = "C# Advanced",
            Duration = "3 Months",
            Fees = 10000m,
            Capacity = 5,
            IsActive = true
        };

        // Act & Assert
        var exception = await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.UpdateAsync(
                course.CourseId, request, CancellationToken.None));

        Assert.Equal(
            "Capacity cannot be lower than current active enrollments.",
            exception.Message);
    }
}
